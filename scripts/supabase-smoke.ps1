param(
  [switch]$StopAfter
)

$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$SupabaseDir = Join-Path $RepoRoot "supabase"
$ConfigPath = Join-Path $SupabaseDir "config.toml"
$SmokeSqlPath = Join-Path $SupabaseDir "smoke/activity_rls_smoke.sql"

function Write-Step {
  param([string]$Message)
  Write-Host "[supabase-smoke] $Message"
}

function Assert-Command {
  param([string]$Name)

  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "Required command '$Name' was not found in PATH."
  }
}

function Sanitize-Output {
  param([string[]]$Lines)

  $secretPattern = "(?i)(anon key|service_role key|jwt secret|db url|database url|api key|secret|password)"

  foreach ($line in $Lines) {
    if ($line -match $secretPattern) {
      "[redacted sensitive CLI output]"
    } else {
      $line
    }
  }
}

function Invoke-Logged {
  param(
    [string]$FilePath,
    [string[]]$Arguments,
    [string]$Label,
    [switch]$PrintOutput
  )

  Write-Step $Label
  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = "Continue"

  try {
    $output = & $FilePath @Arguments 2>&1
    $exitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousErrorActionPreference
  }

  if ($PrintOutput) {
    Sanitize-Output $output | ForEach-Object { Write-Host $_ }
  }

  if ($exitCode -ne 0) {
    Sanitize-Output $output | ForEach-Object { Write-Host $_ }
    throw "'$FilePath $($Arguments -join ' ')' failed with exit code $exitCode."
  }
}

function Get-ProjectId {
  $config = Get-Content -Raw $ConfigPath
  $match = [regex]::Match($config, '(?m)^\s*project_id\s*=\s*"([^"]+)"')

  if (-not $match.Success) {
    throw "Could not read project_id from $ConfigPath."
  }

  return $match.Groups[1].Value
}

function Get-DbContainerName {
  param([string]$ProjectId)

  $expectedName = "supabase_db_$ProjectId"
  $names = & docker ps --format "{{.Names}}" 2>$null

  if ($LASTEXITCODE -ne 0) {
    return $null
  }

  if ($names -contains $expectedName) {
    return $expectedName
  }

  return $names | Where-Object { $_ -like "supabase_db_*" } | Select-Object -First 1
}

function Invoke-SmokeSql {
  param([string]$ContainerName)

  Write-Step "Running SQL smoke assertions"
  $sql = Get-Content -Raw $SmokeSqlPath
  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = "Continue"

  try {
    $output = $sql | & docker exec -i $ContainerName psql -U postgres -d postgres -v ON_ERROR_STOP=1 --no-psqlrc 2>&1
    $exitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousErrorActionPreference
  }

  Sanitize-Output $output | ForEach-Object { Write-Host $_ }

  if ($exitCode -ne 0) {
    throw "SQL smoke assertions failed with exit code $exitCode."
  }
}

Push-Location $RepoRoot

try {
  if (-not (Test-Path $ConfigPath)) {
    throw "Missing Supabase local config at $ConfigPath."
  }

  if (-not (Test-Path $SmokeSqlPath)) {
    throw "Missing smoke SQL at $SmokeSqlPath."
  }

  Write-Step "Checking local prerequisites"
  Assert-Command "docker"
  Assert-Command "pnpm"

  Invoke-Logged "docker" @("--version") "Checking Docker CLI" -PrintOutput
  Invoke-Logged "docker" @("info") "Checking Docker engine" | Out-Null
  Invoke-Logged "pnpm" @("dlx", "supabase", "--version") "Checking Supabase CLI through pnpm dlx" -PrintOutput

  $projectId = Get-ProjectId
  $dbContainer = Get-DbContainerName $projectId

  if (-not $dbContainer) {
    try {
      Invoke-Logged "pnpm" @("dlx", "supabase", "start") "Starting local Supabase stack"
    } catch {
      Write-Step "Supabase start returned non-zero; checking whether the local database is available"
    }

    $dbContainer = Get-DbContainerName $projectId
  } else {
    Write-Step "Local Supabase database container is already running"
  }

  if (-not $dbContainer) {
    throw "Could not find the local Supabase database container after start."
  }

  Invoke-Logged "pnpm" @("dlx", "supabase", "db", "reset") "Resetting local Supabase database"
  Invoke-SmokeSql $dbContainer

  if ($StopAfter) {
    Invoke-Logged "pnpm" @("dlx", "supabase", "stop") "Stopping local Supabase stack"
  }

  Write-Host ""
  Write-Host "PASS Supabase local smoke checks passed."
} catch {
  Write-Host ""
  Write-Host "FAIL Supabase local smoke checks failed."
  Write-Host $_.Exception.Message
  exit 1
} finally {
  Pop-Location
}
