import { FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { studentApi } from "../../api/endpoints";
import { AppIcon } from "../../components/AppIcon";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../hooks/useSocket";
import {
  AttendanceRecord,
  Course,
  Enrollment,
  FeeTransaction,
  MiscellaneousFee,
  Notification,
  StudentAdditionalDetails
} from "../../types";

type StudentTab =
  | "dashboard"
  | "profile"
  | "transactionHistory"
  | "miscFees"
  | "miscTransactionHistory"
  | "semesterRegistration"
  | "attendance"
  | "notifications";

const menuItems: Array<{ key: StudentTab; label: string; icon: Parameters<typeof AppIcon>[0]["name"] }> = [
  { key: "dashboard", label: "Dashboard", icon: "dashboard" },
  { key: "profile", label: "Student Profile", icon: "students" },
  { key: "transactionHistory", label: "Transaction History", icon: "transactions" },
  { key: "miscFees", label: "Miscellaneous Fees", icon: "fees" },
  { key: "miscTransactionHistory", label: "Misc Transaction History", icon: "transactions" },
  { key: "semesterRegistration", label: "Semester Registration", icon: "courses" },
  { key: "attendance", label: "Attendance", icon: "attendance" },
  { key: "notifications", label: "Notifications", icon: "notifications" }
];

const defaultDetails: StudentAdditionalDetails = {
  applicationNumber: "",
  joiningYear: "",
  batch: "",
  semesterLabel: "",
  programme: "",
  programmeType: "",
  branch: "",
  rank: "",
  admissionStatus: "",
  admissionType: "",
  feeType: "",
  seatCategory: "",
  category: "",
  caste: "",
  ojeeRank: "",
  isLateral: "",
  gender: "",
  fatherName: "",
  fatherOccupation: "",
  fatherAadhar: "",
  motherName: "",
  motherOccupation: "",
  motherAadhar: "",
  annualIncome: "",
  bloodGroup: "",
  motherTongue: "",
  religion: "",
  parentMobile: "",
  studentMobile: "",
  studentEmail: "",
  parentEmail: "",
  guardian: "",
  doorNo: "",
  street: "",
  city: "",
  state: "",
  district: ""
};

export function StudentDashboard() {
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();
  const socket = useSocket(token);

  const [tab, setTab] = useState<StudentTab>("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [transactions, setTransactions] = useState<FeeTransaction[]>([]);
  const [miscFees, setMiscFees] = useState<MiscellaneousFee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);

  const [search, setSearch] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: user?.name ?? "",
    phone: user?.studentProfile?.phone ?? "",
    address: user?.studentProfile?.address ?? "",
    department: user?.studentProfile?.department ?? "",
    year: user?.studentProfile?.year?.toString() ?? "",
    avatarUrl: user?.studentProfile?.avatarUrl ?? "",
    dateOfBirth: user?.studentProfile?.dateOfBirth?.slice(0, 10) ?? ""
  });

  const [detailsForm, setDetailsForm] = useState<StudentAdditionalDetails>(defaultDetails);

  useEffect(() => {
    void refreshData();
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on("notification:new", (item: Notification) => setNotifications((prev) => [item, ...prev]));
    return () => {
      socket.off("notification:new");
    };
  }, [socket]);

  function hydrateFormsFromProfile(profile: any) {
    const studentProfile = profile?.studentProfile;
    const ad = (studentProfile?.additionalDetails ?? {}) as StudentAdditionalDetails;

    setProfileForm({
      name: profile?.name ?? "",
      phone: studentProfile?.phone ?? "",
      address: studentProfile?.address ?? "",
      department: studentProfile?.department ?? "",
      year: studentProfile?.year?.toString() ?? "",
      avatarUrl: studentProfile?.avatarUrl ?? "",
      dateOfBirth: studentProfile?.dateOfBirth?.slice(0, 10) ?? ""
    });

    setDetailsForm({ ...defaultDetails, ...ad, studentEmail: ad.studentEmail || profile?.email || "" });
  }

  async function refreshData() {
    try {
      const [profileRes, courseRes, enrollmentRes, notificationRes, transactionRes, miscFeesRes, attendanceRes] =
        await Promise.all([
          studentApi.profile(),
          studentApi.listCourses(),
          studentApi.listEnrollments(),
          studentApi.notifications(),
          studentApi.listTransactions(),
          studentApi.listMiscFees(),
          studentApi.listAttendance()
        ]);

      hydrateFormsFromProfile(profileRes.data);
      setCourses(courseRes.data.data);
      setEnrollments(enrollmentRes.data);
      setNotifications(notificationRes.data);
      setTransactions(transactionRes.data.data);
      setMiscFees(miscFeesRes.data.data);
      setAttendance(attendanceRes.data.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "Failed to load dashboard data");
    }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      await studentApi.updateProfile({
        name: profileForm.name,
        phone: profileForm.phone || null,
        address: profileForm.address || null,
        department: profileForm.department || null,
        year: profileForm.year ? Number(profileForm.year) : null,
        avatarUrl: profileForm.avatarUrl || null,
        dateOfBirth: profileForm.dateOfBirth ? new Date(profileForm.dateOfBirth).toISOString() : null,
        additionalDetails: detailsForm
      });
      setMessage("Profile details updated successfully.");
      setEditingProfile(false);
      await refreshData();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  async function requestEnrollment(courseId: string) {
    setMessage(null);
    setError(null);
    try {
      await studentApi.requestEnrollment(courseId);
      setMessage("Enrollment request submitted.");
      await refreshData();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message ?? "Unable to request enrollment");
    }
  }

  async function markAsRead(notificationId: string) {
    await studentApi.markNotificationRead(notificationId);
    setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, readAt: new Date().toISOString() } : n)));
  }

  const filteredCourses = useMemo(
    () => courses.filter((course) => !search || `${course.name} ${course.code}`.toLowerCase().includes(search.toLowerCase())),
    [courses, search]
  );

  const approvedCourses = enrollments.filter((item) => item.status === "APPROVED");

  return (
    <div className={`erp-shell ${sidebarCollapsed ? "collapsed" : ""}`}>
      <aside className="erp-sidebar">
        <div className="erp-sidebar-top">
          <h2 className="erp-brand">SRES</h2>
          <button className="sidebar-toggle" onClick={() => setSidebarCollapsed((prev) => !prev)}>
            <AppIcon name={sidebarCollapsed ? "chevronRight" : "chevronLeft"} />
          </button>
        </div>

        {menuItems.map((item) => (
          <button key={item.key} className={tab === item.key ? "active" : ""} onClick={() => setTab(item.key)}>
            <AppIcon className="menu-icon" name={item.icon} />
            <span className="menu-text">{item.label}</span>
          </button>
        ))}

        <button className="logout" onClick={() => { logout(); navigate("/login"); }}>
          <AppIcon className="menu-icon" name="logout" />
          <span className="menu-text">Log Out</span>
        </button>
      </aside>

      <main className="erp-content">
        <header className="erp-header"><h1>Student Registration and Enrollment System</h1></header>
        {message ? <p className="success">{message}</p> : null}
        {error ? <p className="error">{error}</p> : null}

        {tab === "dashboard" ? (
          <section className="panel">
            <h2>Welcome {profileForm.name.toUpperCase()}</h2>
            <p className="muted">Registration Number: {user?.registrationNumber}</p>
            <p>Use the menu to manage registration, fees, transactions, attendance, and course enrollment.</p>
          </section>
        ) : null}

        {tab === "profile" ? (
          <section className="panel">
            <div className="topbar">
              <h2 style={{ margin: 0 }}>{profileForm.name.toUpperCase() || "Student Profile"}</h2>
              <button className="btn-secondary" onClick={() => setEditingProfile((prev) => !prev)}>
                {editingProfile ? "Cancel Edit" : "Edit Details"}
              </button>
            </div>

            {!editingProfile ? (
              <div className="profile-layout">
                <div className="profile-summary">
                  <img
                    src={profileForm.avatarUrl || "https://via.placeholder.com/130x150?text=Photo"}
                    alt="Student"
                    className="profile-photo"
                  />
                  <div className="profile-grid">
                    <p><strong>Registration No:</strong> {user?.registrationNumber || "-"}</p>
                    <p><strong>Application No:</strong> {detailsForm.applicationNumber || "-"}</p>
                    <p><strong>Name:</strong> {profileForm.name || "-"}</p>
                    <p><strong>Joining Year:</strong> {detailsForm.joiningYear || "-"}</p>
                    <p><strong>Semester:</strong> {detailsForm.semesterLabel || profileForm.year || "-"}</p>
                    <p><strong>Programme:</strong> {detailsForm.programme || "-"}</p>
                    <p><strong>Programme Type:</strong> {detailsForm.programmeType || "-"}</p>
                    <p><strong>Branch:</strong> {detailsForm.branch || profileForm.department || "-"}</p>
                    <p><strong>Admission Status:</strong> {detailsForm.admissionStatus || "-"}</p>
                  </div>
                </div>

                <div className="profile-three-col">
                  <div className="panel">
                    <h3>Allotment Details</h3>
                    <p><strong>Batch:</strong> {detailsForm.batch || "-"}</p>
                    <p><strong>Admission Type:</strong> {detailsForm.admissionType || "-"}</p>
                    <p><strong>Fee Type:</strong> {detailsForm.feeType || "-"}</p>
                    <p><strong>Seat Category:</strong> {detailsForm.seatCategory || "-"}</p>
                    <p><strong>Category:</strong> {detailsForm.category || "-"}</p>
                    <p><strong>Caste:</strong> {detailsForm.caste || "-"}</p>
                    <p><strong>OJEE Rank:</strong> {detailsForm.ojeeRank || "-"}</p>
                    <p><strong>Is Lateral:</strong> {detailsForm.isLateral || "-"}</p>
                  </div>

                  <div className="panel">
                    <h3>Personal Details</h3>
                    <p><strong>DOB:</strong> {profileForm.dateOfBirth || "-"}</p>
                    <p><strong>Gender:</strong> {detailsForm.gender || "-"}</p>
                    <p><strong>Father Name:</strong> {detailsForm.fatherName || "-"}</p>
                    <p><strong>Father Occupation:</strong> {detailsForm.fatherOccupation || "-"}</p>
                    <p><strong>Father Aadhar:</strong> {detailsForm.fatherAadhar || "-"}</p>
                    <p><strong>Mother Name:</strong> {detailsForm.motherName || "-"}</p>
                    <p><strong>Mother Occupation:</strong> {detailsForm.motherOccupation || "-"}</p>
                    <p><strong>Mother Aadhar:</strong> {detailsForm.motherAadhar || "-"}</p>
                    <p><strong>Annual Income:</strong> {detailsForm.annualIncome || "-"}</p>
                    <p><strong>Blood Group:</strong> {detailsForm.bloodGroup || "-"}</p>
                    <p><strong>Religion:</strong> {detailsForm.religion || "-"}</p>
                  </div>

                  <div className="panel">
                    <h3>Communication Details</h3>
                    <p><strong>Student Mobile:</strong> {detailsForm.studentMobile || profileForm.phone || "-"}</p>
                    <p><strong>Parent Mobile:</strong> {detailsForm.parentMobile || "-"}</p>
                    <p><strong>Student Email:</strong> {detailsForm.studentEmail || user?.email || "-"}</p>
                    <p><strong>Parent Email:</strong> {detailsForm.parentEmail || "-"}</p>
                    <p><strong>Guardian:</strong> {detailsForm.guardian || "-"}</p>
                    <p><strong>Door No:</strong> {detailsForm.doorNo || "-"}</p>
                    <p><strong>Street:</strong> {detailsForm.street || "-"}</p>
                    <p><strong>City:</strong> {detailsForm.city || "-"}</p>
                    <p><strong>State:</strong> {detailsForm.state || "-"}</p>
                    <p><strong>District:</strong> {detailsForm.district || "-"}</p>
                    <p><strong>Address:</strong> {profileForm.address || "-"}</p>
                  </div>
                </div>
              </div>
            ) : (
              <form className="form-grid" onSubmit={saveProfile}>
                <h3>Update Profile Details</h3>
                <div className="grid-2">
                  <label>Full Name<input value={profileForm.name} onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))} required /></label>
                  <label>Registration No.<input value={user?.registrationNumber ?? ""} disabled /></label>
                  <label>Date Of Birth<input type="date" value={profileForm.dateOfBirth} onChange={(e) => setProfileForm((p) => ({ ...p, dateOfBirth: e.target.value }))} /></label>
                  <label>Department<input value={profileForm.department} onChange={(e) => setProfileForm((p) => ({ ...p, department: e.target.value }))} /></label>
                  <label>Academic Year<input type="number" min={1} max={8} value={profileForm.year} onChange={(e) => setProfileForm((p) => ({ ...p, year: e.target.value }))} /></label>
                  <label>Avatar URL<input value={profileForm.avatarUrl} onChange={(e) => setProfileForm((p) => ({ ...p, avatarUrl: e.target.value }))} /></label>
                  <label>Student Mobile<input value={detailsForm.studentMobile || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, studentMobile: e.target.value }))} /></label>
                  <label>Parent Mobile<input value={detailsForm.parentMobile || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, parentMobile: e.target.value }))} /></label>
                  <label>Father Name<input value={detailsForm.fatherName || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, fatherName: e.target.value }))} /></label>
                  <label>Mother Name<input value={detailsForm.motherName || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, motherName: e.target.value }))} /></label>
                  <label>Joining Year<input value={detailsForm.joiningYear || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, joiningYear: e.target.value }))} /></label>
                  <label>Batch<input value={detailsForm.batch || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, batch: e.target.value }))} /></label>
                  <label>Programme<input value={detailsForm.programme || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, programme: e.target.value }))} /></label>
                  <label>Programme Type<input value={detailsForm.programmeType || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, programmeType: e.target.value }))} /></label>
                  <label>Branch<input value={detailsForm.branch || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, branch: e.target.value }))} /></label>
                  <label>Semester Label<input value={detailsForm.semesterLabel || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, semesterLabel: e.target.value }))} /></label>
                  <label>City<input value={detailsForm.city || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, city: e.target.value }))} /></label>
                  <label>State<input value={detailsForm.state || ""} onChange={(e) => setDetailsForm((p) => ({ ...p, state: e.target.value }))} /></label>
                </div>
                <label>Address<textarea rows={2} value={profileForm.address} onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))} /></label>
                <button className="btn-primary" type="submit" disabled={saving}>{saving ? "Saving..." : "Save Profile"}</button>
              </form>
            )}
          </section>
        ) : null}

        {tab === "semesterRegistration" ? (
          <section className="panel">
            <h2>Semester Registration</h2>
            <div className="table-wrap" style={{ marginBottom: 16 }}>
              <table>
                <tbody>
                  <tr><th>Registration No.</th><td>{user?.registrationNumber}</td></tr>
                  <tr><th>Student Name</th><td>{profileForm.name}</td></tr>
                  <tr><th>Sem Registration Status</th><td>{approvedCourses.length > 0 ? <span className="badge approved">COMPLETE</span> : <span className="badge pending">PENDING</span>}</td></tr>
                </tbody>
              </table>
            </div>

            <h3>Registered Subjects</h3>
            <ul>
              {approvedCourses.length === 0 ? <li>No approved subjects yet.</li> : null}
              {approvedCourses.map((item) => <li key={item.id}>{item.course.code}: {item.course.name}</li>)}
            </ul>

            <h3>Available Courses</h3>
            <div className="toolbar"><input placeholder="Search courses" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Code</th><th>Course</th><th>Credits</th><th>Capacity</th><th>Prerequisites</th><th>Action</th></tr></thead>
                <tbody>
                  {filteredCourses.map((course) => (
                    <tr key={course.id}>
                      <td>{course.code}</td>
                      <td>{course.name}</td>
                      <td>{course.credits}</td>
                      <td>{course.approvedEnrollmentCount ?? 0}/{course.capacity}</td>
                      <td>{course.prerequisites.length === 0 ? "None" : course.prerequisites.map((p) => p.prerequisiteCourse.code).join(", ")}</td>
                      <td><button className="btn-primary" onClick={() => requestEnrollment(course.id)}>Request</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {tab === "transactionHistory" ? <section className="panel"><h2>Transaction History</h2><p className="muted">Showing {transactions.length} entry(s)</p><div className="table-wrap"><table className="finance-table"><thead><tr><th>Transaction Date</th><th>Sem</th><th>Regn Fee</th><th>Hostel Fee</th><th>Fine</th><th>Total Amount</th><th>Trans. Amount</th><th>Status</th><th>Message</th></tr></thead><tbody>{transactions.length === 0 ? <tr><td colSpan={9}>No transactions found.</td></tr> : null}{transactions.map((t) => <tr key={t.id}><td>{new Date(t.transactionDate).toLocaleString()}</td><td>{t.semester}</td><td>{t.registrationFee.toFixed(2)}</td><td>{t.hostelFee.toFixed(2)}</td><td>{t.fine.toFixed(2)}</td><td>{t.totalAmount.toFixed(2)}</td><td>{t.transactionAmount.toFixed(2)}</td><td>{t.status}</td><td>{t.message ?? "-"}</td></tr>)}</tbody></table></div></section> : null}
        {tab === "miscFees" ? <section className="panel"><h2>Miscellaneous Fees</h2><div className="table-wrap"><table><thead><tr><th>Fee Type</th><th>Amount</th><th>Due Date</th><th>Status</th><th>Description</th></tr></thead><tbody>{miscFees.length === 0 ? <tr><td colSpan={5}>No miscellaneous fee records found.</td></tr> : null}{miscFees.map((m) => <tr key={m.id}><td>{m.feeType}</td><td>{m.amount.toFixed(2)}</td><td>{m.dueDate ? new Date(m.dueDate).toLocaleDateString() : "-"}</td><td>{m.status}</td><td>{m.description ?? "-"}</td></tr>)}</tbody></table></div></section> : null}
        {tab === "miscTransactionHistory" ? <section className="panel"><h2>Misc Transaction History</h2><div className="table-wrap"><table><thead><tr><th>Fee Type</th><th>Amount</th><th>Paid At</th><th>Status</th></tr></thead><tbody>{miscFees.filter((m) => m.paidAt).length === 0 ? <tr><td colSpan={4}>No misc payment transactions found.</td></tr> : null}{miscFees.filter((m) => m.paidAt).map((m) => <tr key={m.id}><td>{m.feeType}</td><td>{m.amount.toFixed(2)}</td><td>{m.paidAt ? new Date(m.paidAt).toLocaleString() : "-"}</td><td>{m.status}</td></tr>)}</tbody></table></div></section> : null}
        {tab === "attendance" ? (
          <section className="panel attendance-panel">
            <p className="muted attendance-breadcrumb">Attendance / <strong>Attendance Summary</strong></p>
            <h2 className="attendance-title"><AppIcon name="attendance" className="attendance-title-icon" />Attendance Summary</h2>

            <div className="attendance-student-card">
              <div>
                <h3>{profileForm.name.toUpperCase() || "STUDENT"}</h3>
                <span className="attendance-reg-chip">{user?.registrationNumber || "-"}</span>
              </div>
              <div className="attendance-program-row">
                <div>
                  <strong>{detailsForm.programme || "B. Tech."}</strong>
                  <p>{detailsForm.branch || profileForm.department || "-"}</p>
                </div>
                <strong>{detailsForm.semesterLabel || `${profileForm.year || "-"}th Sem`}</strong>
              </div>
            </div>

            <div className="table-wrap">
              <table className="attendance-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Held</th>
                    <th>Attended</th>
                    <th>Percentage</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.length === 0 ? (
                    <tr><td colSpan={4}>No attendance records found.</td></tr>
                  ) : null}
                  {attendance.map((a) => {
                    const pct = a.totalClasses === 0 ? 0 : (a.attendedClasses / a.totalClasses) * 100;
                    return (
                      <tr key={a.id}>
                        <td>
                          <strong>{a.subjectCode}</strong>
                          <div className="muted">{a.subjectName}</div>
                        </td>
                        <td><span className="count-chip">{a.totalClasses}</span></td>
                        <td><span className="count-chip attended">{a.attendedClasses}</span></td>
                        <td>
                          <div className="attend-progress-wrap">
                            <div className="attend-progress-track">
                              <div className="attend-progress-fill" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="attend-pct-chip">{pct.toFixed(1)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
        {tab === "notifications" ? <section className="panel"><h2>Notifications</h2><div className="table-wrap"><table><thead><tr><th>Title</th><th>Message</th><th>Date</th><th>Status</th></tr></thead><tbody>{notifications.map((n) => <tr key={n.id}><td>{n.title}</td><td>{n.message}</td><td>{new Date(n.createdAt).toLocaleString()}</td><td>{n.readAt ? <span className="badge approved">Read</span> : <button className="btn-secondary" onClick={() => markAsRead(n.id)}>Mark Read</button>}</td></tr>)}</tbody></table></div></section> : null}
      </main>
    </div>
  );
}
