import type { ActivityCategory, Faculty, Organization } from "@/lib/types";

export const categoryFixtures: ActivityCategory[] = [
  { id: "cat-academic", slug: "cuoc-thi-hoc-thuat", name: "Cuộc thi & Học thuật" },
  { id: "cat-workshop", slug: "hoi-thao-toa-dam", name: "Hội thảo & Tọa đàm" },
  { id: "cat-community", slug: "khoi-dong", name: "Khối đông" },
  { id: "cat-mini-game", slug: "mini-game", name: "Mini game" },
  { id: "cat-sports", slug: "the-thao-van-nghe", name: "Thể thao & Văn nghệ" },
  { id: "cat-volunteer", slug: "tinh-nguyen", name: "Tình nguyện" },
];

export const facultyFixtures: Faculty[] = [
  { id: "faculty-economics", slug: "kinh-te", name: "Khoa Kinh tế" },
  { id: "faculty-it", slug: "cong-nghe-thong-tin", name: "Khoa Công nghệ thông tin" },
  { id: "faculty-pedagogy", slug: "su-pham", name: "Khoa Sư phạm" },
  { id: "institute-international", slug: "vien-quoc-te", name: "Viện Đào tạo quốc tế" },
];

export const organizationFixtures: Organization[] = [
  {
    id: "org-youth-union",
    slug: "doan-thanh-nien-tdmu",
    name: "Đoàn Thanh niên TDMU",
    type: "youth_union",
  },
  {
    id: "org-student-association",
    slug: "hoi-sinh-vien-tdmu",
    name: "Hội Sinh viên TDMU",
    type: "association",
  },
  {
    id: "org-it-faculty",
    slug: "khoa-cong-nghe-thong-tin",
    name: "Khoa Công nghệ thông tin",
    type: "faculty",
    facultyId: "faculty-it",
  },
  {
    id: "org-economics-faculty",
    slug: "khoa-kinh-te",
    name: "Khoa Kinh tế",
    type: "faculty",
    facultyId: "faculty-economics",
  },
  {
    id: "org-volunteer-club",
    slug: "clb-tinh-nguyen",
    name: "CLB Tình nguyện",
    type: "club",
  },
  {
    id: "org-english-club",
    slug: "clb-tieng-anh",
    name: "CLB Tiếng Anh",
    type: "club",
    facultyId: "institute-international",
  },
];
