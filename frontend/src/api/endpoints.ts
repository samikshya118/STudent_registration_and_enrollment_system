import { api } from "./client";

export const authApi = {
  registerStudent: (payload: {
    name: string;
    email: string;
    registrationNumber: string;
    password: string;
  }) => api.post("/auth/student/register", payload),
  login: (payload: { identifier: string; password: string }) => api.post("/auth/login", payload),
  me: () => api.get("/auth/me")
};

export const studentApi = {
  profile: () => api.get("/students/me"),
  updateProfile: (payload: Record<string, unknown>) => api.put("/students/me", payload),
  listCourses: (params?: Record<string, string | number>) => api.get("/students/courses", { params }),
  requestEnrollment: (courseId: string) => api.post("/students/enrollments", { courseId }),
  listEnrollments: () => api.get("/students/enrollments"),
  listTransactions: (params?: Record<string, string | number>) =>
    api.get("/students/transactions", { params }),
  listMiscFees: (params?: Record<string, string | number>) => api.get("/students/misc-fees", { params }),
  listAttendance: (params?: Record<string, string | number>) => api.get("/students/attendance", { params }),
  notifications: () => api.get("/students/notifications"),
  markNotificationRead: (id: string) => api.patch(`/students/notifications/${id}/read`)
};

export const adminApi = {
  listStudents: (params?: Record<string, string | number>) => api.get("/admin/students", { params }),
  updateStudent: (id: string, payload: Record<string, unknown>) => api.put(`/admin/students/${id}`, payload),
  listCourses: () => api.get("/admin/courses"),
  createCourse: (payload: Record<string, unknown>) => api.post("/admin/courses", payload),
  updateCourse: (id: string, payload: Record<string, unknown>) => api.put(`/admin/courses/${id}`, payload),
  deleteCourse: (id: string) => api.delete(`/admin/courses/${id}`),
  listEnrollments: (params?: Record<string, string | number>) => api.get("/admin/enrollments", { params }),
  reviewEnrollment: (id: string, payload: { decision: "APPROVED" | "REJECTED"; remark?: string }) =>
    api.patch(`/admin/enrollments/${id}/review`, payload),
  reportRegistrations: () => api.get("/admin/reports/registrations"),
  reportEnrollments: () => api.get("/admin/reports/enrollments"),
  reportCapacity: () => api.get("/admin/reports/capacity"),
  auditLogs: () => api.get("/admin/audit-logs")
};
