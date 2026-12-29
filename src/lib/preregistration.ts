import { prisma } from "@/lib/prisma";

export interface PreRegistrationData {
  id?: string;
  registeringFor: string;
  fullName: string;
  surname: string;
  caste: string;
  gender: string;
  mobile: string;
  whatsapp: string;
  email?: string;
  district: string;
  dob?: string;
  birthTime?: string;
  rashi?: string;
  nakshatra?: string;
  age?: string;
  height?: string;
  maritalStatus?: string;
  education?: string;
  profession?: string;
  annualIncome?: string;
  prefAgeMin?: string;
  prefAgeMax?: string;
  prefSubCaste?: string;
  prefEducation?: string;
  photoUrl?: string;
  priorityPass: string;
  createdAt: string;
  ip?: string;
}

export function normalizePhoneNumber(phone?: string | null): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 10) {
    return digits.slice(-10); // Standard 10-digit Indian mobile number
  }
  return digits;
}

function mapDbRecordToData(row: {
  id: string;
  priorityPass: string;
  registeringFor: string;
  fullName: string;
  surname: string;
  caste: string;
  gender: string;
  mobile: string;
  whatsapp: string;
  email: string | null;
  district: string;
  dob: string | null;
  birthTime: string | null;
  rashi: string | null;
  nakshatra: string | null;
  age: string | null;
  height: string | null;
  maritalStatus: string | null;
  education: string | null;
  profession: string | null;
  annualIncome: string | null;
  prefAgeMin: string | null;
  prefAgeMax: string | null;
  prefSubCaste: string | null;
  prefEducation: string | null;
  photoUrl: string | null;
  ip: string | null;
  createdAt: Date;
}): PreRegistrationData {
  return {
    id: row.id,
    priorityPass: row.priorityPass,
    registeringFor: row.registeringFor,
    fullName: row.fullName,
    surname: row.surname,
    caste: row.caste,
    gender: row.gender,
    mobile: row.mobile,
    whatsapp: row.whatsapp,
    email: row.email || "",
    district: row.district,
    dob: row.dob || undefined,
    birthTime: row.birthTime || undefined,
    rashi: row.rashi || undefined,
    nakshatra: row.nakshatra || undefined,
    age: row.age || undefined,
    height: row.height || undefined,
    maritalStatus: row.maritalStatus || undefined,
    education: row.education || undefined,
    profession: row.profession || undefined,
    annualIncome: row.annualIncome || undefined,
    prefAgeMin: row.prefAgeMin || undefined,
    prefAgeMax: row.prefAgeMax || undefined,
    prefSubCaste: row.prefSubCaste || undefined,
    prefEducation: row.prefEducation || undefined,
    photoUrl: row.photoUrl || undefined,
    ip: row.ip || undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getAllPreRegistrations(): Promise<PreRegistrationData[]> {
  const rows = await prisma.preRegistration.findMany({
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapDbRecordToData);
}

export async function getPreRegistrationStats() {
  const startOfTodayUtc = new Date();
  startOfTodayUtc.setUTCHours(0, 0, 0, 0);

  const [total, todayCount, maleCount, femaleCount, districtGroups] = await Promise.all([
    prisma.preRegistration.count(),
    prisma.preRegistration.count({
      where: { createdAt: { gte: startOfTodayUtc } },
    }),
    prisma.preRegistration.count({
      where: { gender: { equals: "Male", mode: "insensitive" } },
    }),
    prisma.preRegistration.count({
      where: { gender: { equals: "Female", mode: "insensitive" } },
    }),
    prisma.preRegistration.groupBy({
      by: ["district"],
      _count: { district: true },
      orderBy: { _count: { district: "desc" } },
      take: 5,
    }),
  ]);

  const topDistricts = districtGroups.map((g) => ({
    name: g.district || "Other",
    count: g._count.district,
  }));

  return {
    total,
    todayCount,
    maleCount,
    femaleCount,
    topDistricts,
  };
}

export async function findPreRegistrationByPhone(
  phone?: string | null
): Promise<PreRegistrationData | null> {
  const norm = normalizePhoneNumber(phone);
  if (!norm || norm.length < 10) return null;

  const existing = await prisma.preRegistration.findFirst({
    where: {
      OR: [{ mobile: norm }, { whatsapp: norm }],
    },
  });

  return existing ? mapDbRecordToData(existing) : null;
}

export async function savePreRegistration(
  data: Omit<PreRegistrationData, "createdAt" | "priorityPass"> & { priorityPass?: string }
): Promise<{ success: boolean; alreadyRegistered: boolean; record: PreRegistrationData }> {
  const normMobile = normalizePhoneNumber(data.mobile);
  const normWhatsapp = normalizePhoneNumber(data.whatsapp) || normMobile;

  const existing =
    (await findPreRegistrationByPhone(normMobile)) ||
    (normWhatsapp !== normMobile ? await findPreRegistrationByPhone(normWhatsapp) : null);

  if (existing) {
    console.log(
      `⚠️ Duplicate pre-registration blocked for phone ${data.mobile}. Existing pass: ${existing.priorityPass}`
    );
    return {
      success: true,
      alreadyRegistered: true,
      record: existing,
    };
  }

  const passNumber =
    data.priorityPass ||
    `ML-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

  try {
    const created = await prisma.preRegistration.create({
      data: {
        priorityPass: passNumber,
        registeringFor: data.registeringFor || "Self",
        fullName: data.fullName?.trim() || "Candidate",
        surname: data.surname?.trim() || "",
        caste: data.caste || "Maratha ( All / Others )",
        gender: data.gender || "",
        mobile: normMobile || data.mobile,
        whatsapp: normWhatsapp || normMobile || data.mobile,
        email: data.email?.trim() || "",
        district: data.district || "Belagavi",
        dob: data.dob || null,
        birthTime: data.birthTime || null,
        rashi: data.rashi || null,
        nakshatra: data.nakshatra || null,
        age: data.age ? String(data.age) : null,
        height: data.height || null,
        maritalStatus: data.maritalStatus || null,
        education: data.education || null,
        profession: data.profession || null,
        annualIncome: data.annualIncome || null,
        prefAgeMin: data.prefAgeMin ? String(data.prefAgeMin) : null,
        prefAgeMax: data.prefAgeMax ? String(data.prefAgeMax) : null,
        prefSubCaste: data.prefSubCaste || null,
        prefEducation: data.prefEducation || null,
        photoUrl: data.photoUrl || null,
        ip: data.ip || null,
      },
    });

    const record = mapDbRecordToData(created);
    console.log(
      `✅ Saved new pre-registration to Supabase for ${record.fullName} (${record.mobile}) with pass ${record.priorityPass}`
    );

    return {
      success: true,
      alreadyRegistered: false,
      record,
    };
  } catch (err: any) {
    // Handle race-condition unique constraint violations gracefully
    if (err?.code === "P2002") {
      const raceExisting = await findPreRegistrationByPhone(normMobile);
      if (raceExisting) {
        return {
          success: true,
          alreadyRegistered: true,
          record: raceExisting,
        };
      }
    }
    throw err;
  }
}

// Convert all registrations into CSV string with UTF-8 BOM
export async function generatePreRegistrationsCsv(
  records?: PreRegistrationData[]
): Promise<string> {
  const data = records || (await getAllPreRegistrations());

  const headers = [
    "VIP Pass ID",
    "Registration Date",
    "Candidate Name",
    "Surname",
    "Gender",
    "Caste / Sub-Caste",
    "Mobile Number",
    "WhatsApp Number",
    "Email",
    "District",
    "Registered By",
    "Age",
    "Date of Birth",
    "Birth Time",
    "Rashi",
    "Nakshatra",
    "Height",
    "Marital Status",
    "Education",
    "Profession",
    "Annual Income",
    "Partner Sub-Caste Pref",
    "Partner Age Pref",
    "Partner Education Pref",
    "Photo Uploaded",
  ];

  const escapeCsv = (val?: any) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = data.map((r) => [
    escapeCsv(r.priorityPass),
    escapeCsv(r.createdAt ? new Date(r.createdAt).toLocaleString("en-IN") : ""),
    escapeCsv(r.fullName),
    escapeCsv(r.surname),
    escapeCsv(r.gender),
    escapeCsv(r.caste),
    escapeCsv(r.mobile),
    escapeCsv(r.whatsapp),
    escapeCsv(r.email),
    escapeCsv(r.district),
    escapeCsv(r.registeringFor),
    escapeCsv(r.age),
    escapeCsv(r.dob),
    escapeCsv(r.birthTime),
    escapeCsv(r.rashi),
    escapeCsv(r.nakshatra),
    escapeCsv(r.height),
    escapeCsv(r.maritalStatus),
    escapeCsv(r.education),
    escapeCsv(r.profession),
    escapeCsv(r.annualIncome),
    escapeCsv(r.prefSubCaste),
    escapeCsv(r.prefAgeMin && r.prefAgeMax ? `${r.prefAgeMin} - ${r.prefAgeMax} Yrs` : ""),
    escapeCsv(r.prefEducation),
    escapeCsv(r.photoUrl ? "YES" : "NO"),
  ]);

  // UTF-8 BOM: \uFEFF ensures Excel and Numbers display Kannada & special characters perfectly
  return "\uFEFF" + [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");
}
