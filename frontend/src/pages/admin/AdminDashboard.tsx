import { FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../../api/endpoints";
import { AppIcon } from "../../components/AppIcon";
import { useAuth } from "../../context/AuthContext";
import { Course, Enrollment, User } from "../../types";

type AdminTab = "dashboard" | "students" | "courses" | "enrollments" | "reports";

export function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [students, setStudents] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [reports, setReports] = useState({
    enrollments: [] as Array<{ status: string; _count: { _all: number } }>,
    capacity: [] as Array<{
      courseId: string;
      code: string;
      name: string;
      capacity: number;
      approvedEnrollments: number;
      utilizationPercent: number;
    }>
  });

  const [studentSearch, setStudentSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [courseForm, setCourseForm] = useState({
    code: "",
    name: "",
    description: "",
    credits: 3,
    capacity: 30,
    prerequisiteCourseIds: ""
  });

  useEffect(() => {
    void loadAll();
  }, []);

  async function loadAll() {
    try {
      const [studentsRes, coursesRes, enrollmentsRes, enrollmentReportRes, capacityRes] = await Promise.all([
        adminApi.listStudents(),
        adminApi.listCourses(),
        adminApi.listEnrollments(),
        adminApi.reportEnrollments(),
        adminApi.reportCapacity()
      ]);

      setStudents(studentsRes.data.data);
      setCourses(coursesRes.data);
      setEnrollments(enrollmentsRes.data.data);
      setReports({
        enrollments: enrollmentReportRes.data,
        capacity: capacityRes.data
      });
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "Failed to load admin data");
    }
  }

  async function updateStudentStatus(id: string, isActive: boolean) {
    setFeedback(null);
    setError(null);
    try {
      await adminApi.updateStudent(id, { isActive });
      setFeedback("Student record updated.");
      await loadAll();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "Failed to update student");
    }
  }

  async function createCourse(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setError(null);

    try {
      await adminApi.createCourse({
        code: courseForm.code,
        name: courseForm.name,
        description: courseForm.description || null,
        credits: Number(courseForm.credits),
        capacity: Number(courseForm.capacity),
        prerequisiteCourseIds: courseForm.prerequisiteCourseIds
          ? courseForm.prerequisiteCourseIds.split(",").map((item) => item.trim())
          : []
      });

      setFeedback("Course created.");
      setCourseForm({
        code: "",
        name: "",
        description: "",
        credits: 3,
        capacity: 30,
        prerequisiteCourseIds: ""
      });
      await loadAll();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "Failed to create course");
    }
  }

  async function deleteCourse(courseId: string) {
    setFeedback(null);
    setError(null);
    try {
      await adminApi.deleteCourse(courseId);
      setFeedback("Course deleted.");
      await loadAll();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "Failed to delete course");
    }
  }

  async function reviewEnrollment(id: string, decision: "APPROVED" | "REJECTED") {
    setFeedback(null);
    setError(null);
    try {
      await adminApi.reviewEnrollment(id, { decision });
      setFeedback(`Enrollment ${decision.toLowerCase()} successfully.`);
      await loadAll();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "Failed to review enrollment");
    }
  }

  const filteredStudents = useMemo(
    () =>
      students.filter((student) => {
        if (!studentSearch) return true;
        const haystack = `${student.name} ${student.email} ${student.registrationNumber ?? ""}`.toLowerCase();
        return haystack.includes(studentSearch.toLowerCase());
      }),
    [students, studentSearch]
  );

  const filteredEnrollments = useMemo(
    () => enrollments.filter((enrollment) => !statusFilter || enrollment.status === statusFilter),
    [enrollments, statusFilter]
  );

  const totalStudents = students.length;
  const totalCourses = courses.length;
  const totalRequests = enrollments.length;
  const approvedRequests = enrollments.filter((e) => e.status === "APPROVED").length;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand-row">
          <div className="admin-badge">AD</div>
          <h2>SRES Admin</h2>
        </div>

        <button className={tab === "dashboard" ? "active" : ""} onClick={() => setTab("dashboard")}>
          <AppIcon className="menu-icon" name="dashboard" />
          <span>Dashboard</span>
        </button>
        <button className={tab === "students" ? "active" : ""} onClick={() => setTab("students")}>
          <AppIcon className="menu-icon" name="students" />
          <span>Students</span>
        </button>
        <button className={tab === "courses" ? "active" : ""} onClick={() => setTab("courses")}>
          <AppIcon className="menu-icon" name="courses" />
          <span>Courses</span>
        </button>
        <button className={tab === "enrollments" ? "active" : ""} onClick={() => setTab("enrollments")}>
          <AppIcon className="menu-icon" name="enrollments" />
          <span>Enrollments</span>
        </button>
        <button className={tab === "reports" ? "active" : ""} onClick={() => setTab("reports")}>
          <AppIcon className="menu-icon" name="reports" />
          <span>Reports</span>
        </button>

        <button
          className="admin-logout"
          onClick={() => {
            logout();
            navigate("/login");
          }}
        >
          <AppIcon className="menu-icon" name="logout" />
          <span>Log Out</span>
        </button>
      </aside>

      <main className="admin-content">
        {feedback ? <p className="success">{feedback}</p> : null}
        {error ? <p className="error">{error}</p> : null}

        {tab === "dashboard" ? (
          <section>
            <h1 className="admin-title">System Reports</h1>
            <p className="admin-subtitle">Analytics and statistics overview.</p>

            <div className="admin-metrics">
              <div className="admin-metric-card"><p>Total Students</p><h3>{totalStudents}</h3></div>
              <div className="admin-metric-card"><p>Total Courses</p><h3>{totalCourses}</h3></div>
              <div className="admin-metric-card"><p>Total Requests</p><h3>{totalRequests}</h3></div>
              <div className="admin-metric-card"><p>Approved Enrollments</p><h3>{approvedRequests}</h3></div>
            </div>

            <div className="admin-panel">
              <h2>Course Capacity Utilization</h2>
              <p>Current enrollment vs maximum capacity</p>
              {reports.capacity.map((item) => (
                <div key={item.courseId} className="util-row">
                  <div className="util-head">
                    <span>{item.code} - {item.name}</span>
                    <span>{item.approvedEnrollments} / {item.capacity} ({item.utilizationPercent}%)</span>
                  </div>
                  <div className="util-track">
                    <div style={{ width: `${item.utilizationPercent}%` }} className="util-fill" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {tab === "students" ? (
          <section>
            <h1 className="admin-title">Student Directory</h1>
            <p className="admin-subtitle">Manage student records and profiles.</p>
            <div className="admin-panel">
              <div className="toolbar">
                <input placeholder="Search students..." value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} />
              </div>
              <div className="table-wrap admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Student</th><th>Student ID</th><th>Department</th><th>Semester</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {filteredStudents.map((student) => (
                      <tr key={student.id}>
                        <td className="student-cell"><AppIcon className="avatar-icon" name="user" /><div><strong>{student.name}</strong><div>{student.email}</div></div></td>
                        <td>{student.registrationNumber ?? "-"}</td>
                        <td>{student.studentProfile?.department ?? "-"}</td>
                        <td>{student.studentProfile?.year ?? "-"}</td>
                        <td>{student.isActive ? "Active" : "Inactive"}</td>
                        <td><button className="btn-secondary" onClick={() => updateStudentStatus(student.id, !(student.isActive ?? true))}>Toggle</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        ) : null}

        {tab === "courses" ? (
          <section>
            <h1 className="admin-title">Course Management</h1>
            <p className="admin-subtitle">Create, update, and manage course offerings.</p>
            <div className="admin-course-grid">
              <div className="admin-panel">
                <h2>All Courses</h2>
                <div className="table-wrap admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>Code</th><th>Course Name</th><th>CR</th><th>CAP</th><th>Actions</th></tr></thead>
                    <tbody>
                      {courses.map((course) => (
                        <tr key={course.id}>
                          <td><strong>{course.code}</strong></td>
                          <td>{course.name}</td>
                          <td>{course.credits}</td>
                          <td>{course.capacity}</td>
                          <td><button className="icon-danger" onClick={() => deleteCourse(course.id)}><AppIcon name="trash" /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <form className="admin-panel form-grid" onSubmit={createCourse}>
                <h2>Add New Course</h2>
                <label>Course Code<input value={courseForm.code} onChange={(e) => setCourseForm((p) => ({ ...p, code: e.target.value }))} required /></label>
                <label>Course Name<input value={courseForm.name} onChange={(e) => setCourseForm((p) => ({ ...p, name: e.target.value }))} required /></label>
                <label>Description<textarea rows={3} value={courseForm.description} onChange={(e) => setCourseForm((p) => ({ ...p, description: e.target.value }))} /></label>
                <div className="grid-2">
                  <label>Credits<input type="number" min={1} max={10} value={courseForm.credits} onChange={(e) => setCourseForm((p) => ({ ...p, credits: Number(e.target.value) }))} /></label>
                  <label>Capacity<input type="number" min={1} value={courseForm.capacity} onChange={(e) => setCourseForm((p) => ({ ...p, capacity: Number(e.target.value) }))} /></label>
                </div>
                <label>Prerequisite Course IDs<input value={courseForm.prerequisiteCourseIds} onChange={(e) => setCourseForm((p) => ({ ...p, prerequisiteCourseIds: e.target.value }))} /></label>
                <button className="btn-primary" type="submit">Create Course</button>
              </form>
            </div>
          </section>
        ) : null}

        {tab === "enrollments" ? (
          <section>
            <h1 className="admin-title">Enrollment Requests</h1>
            <p className="admin-subtitle">Review and process student enrollment requests.</p>
            <div className="admin-panel">
              <div className="toolbar">
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="">All statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>
              <div className="table-wrap admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Student</th><th>Course</th><th>Status</th><th>Requested</th><th>Action</th></tr></thead>
                  <tbody>
                    {filteredEnrollments.map((enrollment) => (
                      <tr key={enrollment.id}>
                        <td>{enrollment.user?.name}</td>
                        <td>{enrollment.course.code} - {enrollment.course.name}</td>
                        <td><span className={`badge ${enrollment.status.toLowerCase()}`}>{enrollment.status}</span></td>
                        <td>{new Date(enrollment.requestedAt).toLocaleString()}</td>
                        <td>
                          {enrollment.status === "PENDING" ? (
                            <div className="toolbar">
                              <button className="btn-primary" onClick={() => reviewEnrollment(enrollment.id, "APPROVED")}>Approve</button>
                              <button className="btn-danger" onClick={() => reviewEnrollment(enrollment.id, "REJECTED")}>Reject</button>
                            </div>
                          ) : "Reviewed"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        ) : null}

        {tab === "reports" ? (
          <section>
            <h1 className="admin-title">Enrollment Reports</h1>
            <p className="admin-subtitle">Status distribution and export tools.</p>
            <div className="admin-metrics">
              {reports.enrollments.map((item) => (
                <div key={item.status} className="admin-metric-card"><p>{item.status}</p><h3>{item._count._all}</h3></div>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
