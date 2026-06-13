export type ProductionEnv = Record<string, string | undefined>;

export type ProductionEnvResult = {
  ok: boolean;
  errors: string[];
};

export function validateProductionEnv(env: ProductionEnv): ProductionEnvResult;
