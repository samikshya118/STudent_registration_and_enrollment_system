export type Role = "STUDENT" | "ADMIN";

export interface StudentProfile {
  id: string;
  userId: string;
  phone?: string | null;
  address?: string | null;
  department?: string | null;
  year?: number | null;
  avatarUrl?: string | null;
  dateOfBirth?: string | null;
  additionalDetails?: StudentAdditionalDetails | null;
}

export interface StudentAdditionalDetails {
  applicationNumber?: string;
  joiningYear?: string;
  batch?: string;
  semesterLabel?: string;
  programme?: string;
  programmeType?: string;
  branch?: string;
  rank?: string;
  admissionStatus?: string;
  admissionType?: string;
  feeType?: string;
  seatCategory?: string;
  category?: string;
  caste?: string;
  ojeeRank?: string;
  isLateral?: string;
  gender?: string;
  fatherName?: string;
  fatherOccupation?: string;
  fatherAadhar?: string;
  motherName?: string;
  motherOccupation?: string;
  motherAadhar?: string;
  annualIncome?: string;
  bloodGroup?: string;
  motherTongue?: string;
  religion?: string;
  parentMobile?: string;
  studentMobile?: string;
  studentEmail?: string;
  parentEmail?: string;
  guardian?: string;
  doorNo?: string;
  street?: string;
  city?: string;
  state?: string;
  district?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  registrationNumber?: string | null;
  role: Role;
  isActive?: boolean;
  studentProfile?: StudentProfile | null;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  credits: number;
  capacity: number;
  isActive: boolean;
  approvedEnrollmentCount?: number;
  prerequisites: Array<{
    id: string;
    prerequisiteCourse: {
      id: string;
      code: string;
      name: string;
    };
  }>;
}

export interface Enrollment {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  remark?: string | null;
  requestedAt: string;
  reviewedAt?: string | null;
  userId: string;
  courseId: string;
  course: Course;
  user?: Pick<User, "id" | "name" | "email" | "registrationNumber">;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  readAt?: string | null;
  createdAt: string;
}

export interface FeeTransaction {
  id: string;
  semester: number;
  registrationFee: number;
  hostelFee: number;
  fine: number;
  totalAmount: number;
  transactionAmount: number;
  status: "PENDING" | "SUCCESS" | "FAILED";
  message?: string | null;
  transactionDate: string;
}

export interface MiscellaneousFee {
  id: string;
  feeType: string;
  amount: number;
  dueDate?: string | null;
  paidAt?: string | null;
  status: "PENDING" | "SUCCESS" | "FAILED";
  description?: string | null;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  subjectCode: string;
  subjectName: string;
  totalClasses: number;
  attendedClasses: number;
  attendanceDate: string;
}
