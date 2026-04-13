import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { collection, addDoc, query, getDocs, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

function Admin() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Staff"); 
  const [loading, setLoading] = useState(true);
  
  const [staffList, setStaffList] = useState([]);
  const [clientList, setClientList] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [staffCompanies, setStaffCompanies] = useState({}); 
  const [staffWorkload, setStaffWorkload] = useState({}); 
  
  const [globalSearch, setGlobalSearch] = useState(""); 
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  
  // Split Staff Name Fields
  const [newStaffFirstName, setNewStaffFirstName] = useState("");
  const [newStaffLastName, setNewStaffLastName] = useState("");
  const [newStaffUser, setNewStaffUser] = useState("");
  const [newStaffPass, setNewStaffPass] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Manage Modals
  const [manageStaffModal, setManageStaffModal] = useState(null);
  const [manageClientModal, setManageClientModal] = useState(null);
  const [showManagePassword, setShowManagePassword] = useState(false);

  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const toastTimeoutRef = useRef(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Revoke Modal State
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [staffToRevoke, setStaffToRevoke] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3500);
  };

  useEffect(() => {
    const user = sessionStorage.getItem("currentUser");
    if (user !== "Admin") navigate("/login");
    else loadData();
    return () => { if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current); };
  }, [navigate]);

  useEffect(() => {
      setCurrentPage(1);
      setGlobalSearch("");
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
        const qBook = query(collection(db, "bookings"));
        const snapBook = await getDocs(qBook);
        const compMap = {};
        const workloadMap = {}; 

        snapBook.forEach(doc => {
            const data = doc.data();
            if(data.assignedTo) {
                if(!compMap[data.assignedTo]) compMap[data.assignedTo] = new Set();
                compMap[data.assignedTo].add(data.companyName);

                const isActive = ["Pending", "Approved", "Loaded"].includes(data.status);
                if (isActive) {
                    workloadMap[data.assignedTo] = (workloadMap[data.assignedTo] || 0) + 1;
                }
            }
        });
        Object.keys(compMap).forEach(k => compMap[k] = Array.from(compMap[k]));
        
        setStaffCompanies(compMap);
        setStaffWorkload(workloadMap);

        const qStaff = query(collection(db, "users"));
        const snapStaff = await getDocs(qStaff);
        const staff = []; snapStaff.forEach((d) => staff.push({ id: d.id, ...d.data() }));
        setStaffList(staff.filter(s => s.role === "staff"));

        const qClients = query(collection(db, "clients"));
        const snapClients = await getDocs(qClients);
        const clients = []; snapClients.forEach((d) => clients.push({ id: d.id, ...d.data() }));
        clients.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
        setClientList(clients);

        const qFeed = query(collection(db, "feedback"));
        const snapFeed = await getDocs(qFeed);
        const fbacks = []; snapFeed.forEach((d) => fbacks.push({ id: d.id, ...d.data() }));
        fbacks.sort((a, b) => (b.timestamp?.seconds || 0) < (a.timestamp?.seconds || 0) ? 1 : -1);
        setFeedbackList(fbacks);
    } catch(err) { 
        showToast("Error loading dashboard data.", "error"); 
    } finally {
        setLoading(false);
    }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!newStaffFirstName || !newStaffLastName || !newStaffUser || !newStaffPass) return showToast("Please fill all fields.", "error");
    setLoading(true);
    try {
      const fullName = `${newStaffFirstName.trim()} ${newStaffLastName.trim()}`;
      await addDoc(collection(db, "users"), { 
          name: fullName, 
          firstName: newStaffFirstName.trim(), 
          lastName: newStaffLastName.trim(), 
          username: newStaffUser, 
          password: newStaffPass, 
          role: "staff" 
      });
      showToast("Staff Account Successfully Created!", "success");
      setNewStaffFirstName(""); setNewStaffLastName(""); setNewStaffUser(""); setNewStaffPass("");
      loadData();
    } catch (err) { 
      setLoading(false); showToast("Error creating account.", "error"); 
    }
  };

  const handleUpdateStaff = async (e) => {
      e.preventDefault();
      setLoading(true);
      try {
          await updateDoc(doc(db, "users", manageStaffModal.id), {
              firstName: manageStaffModal.firstName,
              lastName: manageStaffModal.lastName,
              name: `${manageStaffModal.firstName} ${manageStaffModal.lastName}`,
              username: manageStaffModal.username,
              password: manageStaffModal.password
          });
          showToast("Staff details updated successfully.", "success");
          setManageStaffModal(null);
          loadData();
      } catch (err) {
          setLoading(false);
          showToast("Error updating staff.", "error");
      }
  };

  const handleUpdateClientDetails = async (e) => {
      e.preventDefault();
      setLoading(true);
      try {
          await updateDoc(doc(db, "clients", manageClientModal.id), {
              name: manageClientModal.name,
              email: manageClientModal.email,
              contact: manageClientModal.contact,
              password: manageClientModal.password
          });
          showToast("Client details updated successfully.", "success");
          setManageClientModal(null);
          loadData();
      } catch (err) {
          setLoading(false);
          showToast("Error updating client.", "error");
      }
  };

  const confirmRevokeStaff = async () => {
    if (!staffToRevoke) return;
    setLoading(true);
    try { 
        await deleteDoc(doc(db, "users", staffToRevoke.id)); 
        showToast("Staff access revoked.", "success"); 
        setShowRevokeModal(false);
        setStaffToRevoke(null);
        loadData(); 
    } catch (err) { 
        setLoading(false); 
        showToast("Error deleting account.", "error"); 
    }
  };

  const handleDeleteFeedback = async (id) => {
      if (window.confirm("Permanently delete this feedback record?")) {
          try {
              await deleteDoc(doc(db, "feedback", id));
              showToast("Feedback record deleted.", "success");
              loadData();
          } catch (err) { showToast("Error deleting feedback.", "error"); }
      }
  };

  const handleUpdateClientStatus = async (id, newStatus) => {
      setLoading(true);
      try {
          await updateDoc(doc(db, "clients", id), { accountStatus: newStatus });
          showToast(`Client account marked as ${newStatus}.`, "success");
          loadData();
      } catch (err) {
          setLoading(false);
          showToast("Error updating client status.", "error");
      }
  };

  const handleGlobalSubmit = (e) => {
    e.preventDefault();
    const searchVal = globalSearch.trim().toUpperCase();
    
    if (searchVal.startsWith("GIG-")) {
        window.open(`/tracking?ref=${searchVal}`, '_blank');
    } else if (searchVal) {
        showToast("To track a shipment, please enter a valid GIG Reference ID.", "error");
    }
  };

  let currentData = [];
  if (activeTab === "Staff") {
      currentData = staffList.filter(s => 
          (s.name || "").toLowerCase().includes(globalSearch.toLowerCase()) || 
          (s.username || "").toLowerCase().includes(globalSearch.toLowerCase())
      );
  } else if (activeTab === "Clients") {
      currentData = clientList.filter(c => 
          (c.name || "").toLowerCase().includes(globalSearch.toLowerCase()) || 
          (c.email || "").toLowerCase().includes(globalSearch.toLowerCase())
      );
  } else if (activeTab === "Feedback") {
      currentData = feedbackList.filter(f => 
          (f.clientName || "").toLowerCase().includes(globalSearch.toLowerCase()) ||
          (f.message || "").toLowerCase().includes(globalSearch.toLowerCase())
      ); 
  }

  const pendingClientsCount = clientList.filter(c => c.accountStatus === "pending").length;

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const paginatedData = currentData.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(currentData.length / itemsPerPage) || 1;

  const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(prev => prev + 1); };
  const handlePrevPage = () => { if (currentPage > 1) setCurrentPage(prev => prev - 1); };

  return (
    <>
      {toast.show && (
        <div style={{
            position: "fixed",
            top: "30px",
            right: "30px",
            backgroundColor: toast.type === "error" ? "#FF4C4C" : "var(--gig-black)",
            color: toast.type === "error" ? "white" : "var(--gig-yellow)",
            padding: "15px 25px",
            borderRadius: "8px",
            fontWeight: "700",
            boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: "10px",
            animation: "slideInRight 0.3s ease-out"
        }}>
            <i className={`fa-solid ${toast.type === "error" ? "fa-circle-exclamation" : "fa-circle-check"}`}></i>
            {toast.message}
        </div>
      )}

      {loading && (
        <div className="loading-overlay">
           <div className="truck-loader-container">
               <div className="truck-line"></div>
               <div className="truck-body">
                   <div className="truck-wheel wheel-1"></div>
                   <div className="truck-wheel wheel-2"></div>
               </div>
           </div>
           <p style={{marginTop: "30px", fontWeight: "800", color: "var(--gig-black)", letterSpacing: "2px", textTransform: "uppercase"}}>Loading...</p>
        </div>
      )}

      {/* MANAGE STAFF MODAL */}
      {manageStaffModal && (
          <div className="modal-overlay" onClick={() => setManageStaffModal(null)}>
              <form className="modal-content" onClick={(e) => e.stopPropagation()} onSubmit={handleUpdateStaff} style={{ textAlign: "left", maxWidth: "500px" }}>
                  <h3 style={{ margin: "0 0 5px 0", fontSize: "1.6rem", fontWeight: "900" }}><i className="fa-solid fa-user-gear" style={{color: "var(--gig-yellow)", marginRight: "8px"}}></i> Manage Staff Details</h3>
                  <p style={{ color: "var(--gig-grey)", marginBottom: "25px", fontSize: "0.9rem" }}>Update employee information or reset access keys.</p>
                  
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "15px" }}>
                      <div>
                          <label style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)" }}>First Name</label>
                          <input type="text" required value={manageStaffModal.firstName || ""} onChange={(e) => setManageStaffModal({...manageStaffModal, firstName: e.target.value})} />
                      </div>
                      <div>
                          <label style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)" }}>Last Name</label>
                          <input type="text" required value={manageStaffModal.lastName || ""} onChange={(e) => setManageStaffModal({...manageStaffModal, lastName: e.target.value})} />
                      </div>
                  </div>

                  <div style={{ marginBottom: "15px" }}>
                      <label style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)" }}>System ID (Username)</label>
                      <input type="text" required value={manageStaffModal.username || ""} onChange={(e) => setManageStaffModal({...manageStaffModal, username: e.target.value})} />
                  </div>

                  <div style={{ marginBottom: "30px" }}>
                      <label style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)" }}>Access Key (Password)</label>
                      <div className="password-wrapper">
                          <input type={showManagePassword ? "text" : "password"} required value={manageStaffModal.password || ""} onChange={(e) => setManageStaffModal({...manageStaffModal, password: e.target.value})} />
                          <i className={showManagePassword ? "fa-solid fa-eye-slash" : "fa-solid fa-eye"} onClick={() => setShowManagePassword(!showManagePassword)}></i>
                      </div>
                  </div>

                  <div style={{ display: "flex", gap: "10px" }}>
                      <button type="submit" className="btn-primary" style={{ flex: 1 }}>SAVE CHANGES</button>
                      <button type="button" className="btn-outline" style={{ flex: 1 }} onClick={() => setManageStaffModal(null)}>CANCEL</button>
                  </div>
              </form>
          </div>
      )}

      {/* MANAGE CLIENT MODAL */}
      {manageClientModal && (
          <div className="modal-overlay" onClick={() => setManageClientModal(null)}>
              <form className="modal-content" onClick={(e) => e.stopPropagation()} onSubmit={handleUpdateClientDetails} style={{ textAlign: "left", maxWidth: "500px" }}>
                  <h3 style={{ margin: "0 0 5px 0", fontSize: "1.6rem", fontWeight: "900" }}><i className="fa-solid fa-building-user" style={{color: "var(--gig-yellow)", marginRight: "8px"}}></i> Manage Client Details</h3>
                  <p style={{ color: "var(--gig-grey)", marginBottom: "25px", fontSize: "0.9rem" }}>Update corporate information or reset access keys.</p>
                  
                  <div style={{ marginBottom: "15px" }}>
                      <label style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)" }}>Corporate Entity</label>
                      <input type="text" required value={manageClientModal.name || ""} onChange={(e) => setManageClientModal({...manageClientModal, name: e.target.value})} />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "15px" }}>
                      <div>
                          <label style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)" }}>Contact Number</label>
                          <input type="text" required value={manageClientModal.contact || ""} onChange={(e) => setManageClientModal({...manageClientModal, contact: e.target.value})} />
                      </div>
                      <div>
                          <label style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)" }}>Registered Email</label>
                          <input type="email" required value={manageClientModal.email || ""} onChange={(e) => setManageClientModal({...manageClientModal, email: e.target.value})} />
                      </div>
                  </div>

                  <div style={{ marginBottom: "30px" }}>
                      <label style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)" }}>Access Key (Password)</label>
                      <div className="password-wrapper">
                          <input type={showManagePassword ? "text" : "password"} required value={manageClientModal.password || ""} onChange={(e) => setManageClientModal({...manageClientModal, password: e.target.value})} />
                          <i className={showManagePassword ? "fa-solid fa-eye-slash" : "fa-solid fa-eye"} onClick={() => setShowManagePassword(!showManagePassword)}></i>
                      </div>
                  </div>

                  <div style={{ display: "flex", gap: "10px" }}>
                      <button type="submit" className="btn-primary" style={{ flex: 1 }}>SAVE CHANGES</button>
                      <button type="button" className="btn-outline" style={{ flex: 1 }} onClick={() => setManageClientModal(null)}>CANCEL</button>
                  </div>
              </form>
          </div>
      )}

      <header>
        <div style={{display: "flex", alignItems: "center", gap: "40px"}}>
           <div className="logo">
              <Link to="/"><h2>GIG<span style={{color: "var(--gig-yellow)"}}>.</span>LOGISTICS</h2></Link>
           </div>
        </div>
        
        <form className="track-trace" onSubmit={handleGlobalSubmit} style={{maxWidth: "500px"}}>
          <i className="fa-solid fa-magnifying-glass"></i>
          <input 
            type="text" 
            placeholder="Search records or Enter Ref ID to track..." 
            value={globalSearch} 
            onChange={(e) => setGlobalSearch(e.target.value)} 
          />
          <button type="submit" title="Track Reference ID">TRACK</button>
        </form>

        <div className="header-actions">
          <Link to="/" className="btn-nav" style={{marginRight: '15px'}}><i className="fa-solid fa-house" style={{color: "var(--gig-yellow)"}}></i> Home</Link>
          
          <div style={{position: "relative", borderLeft: "2px solid var(--gig-light-grey)", paddingLeft: "15px", marginLeft: "5px"}}>
              <button onClick={() => setShowProfileDropdown(!showProfileDropdown)} style={{background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center"}}>
                  <i className="fa-solid fa-user-shield" style={{color: "var(--gig-yellow)", fontSize: "1.4rem", marginRight: "8px"}}></i>
                  <span style={{color: "var(--gig-black)", fontWeight: "800", fontSize: "1rem"}}>Administrator</span>
                  <i className="fa-solid fa-chevron-down" style={{color: "var(--gig-grey)", fontSize: "0.75rem", marginLeft: "8px"}}></i>
              </button>

              {showProfileDropdown && (
                  <div className="profile-dropdown">
                      <div style={{borderBottom: "1px solid var(--gig-light-grey)", paddingBottom: "15px", marginBottom: "15px"}}>
                          <h4 style={{margin: "0 0 5px 0", fontSize: "1.1rem", fontWeight: "900", color: "var(--gig-black)"}}>Master Control</h4>
                          <p style={{margin: 0, fontSize: "0.85rem", color: "var(--gig-grey)", fontWeight: "600"}}>System Administration</p>
                      </div>
                      <button onClick={() => {sessionStorage.clear(); navigate('/login');}} style={{width: "100%", padding: "10px", borderRadius: "8px", backgroundColor: "#FDEDEC", color: "var(--danger-red)", border: "1px solid rgba(231, 76, 60, 0.2)", fontWeight: "800", cursor: "pointer", transition: "0.2s"}}>
                          <i className="fa-solid fa-arrow-right-from-bracket"></i> LOG OUT
                      </button>
                  </div>
              )}
          </div>
        </div>
      </header>

      <main className="dashboard-layout" style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 20px" }}>
        
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "25px", marginBottom: "40px" }}>
            <div className="card" style={{ padding: "30px", margin: 0, display: "flex", alignItems: "center", gap: "20px" }}>
                <div style={{ width: "60px", height: "60px", background: "var(--gig-black)", borderRadius: "16px", display: "flex", justifyContent: "center", alignItems: "center", color: "var(--gig-yellow)", fontSize: "1.5rem" }}>
                    <i className="fa-solid fa-users-gear"></i>
                </div>
                <div>
                    <h2 style={{ margin: "0 0 5px 0", fontSize: "2rem", fontWeight: "900" }}>{staffList.length}</h2>
                    <p style={{ margin: 0, color: "var(--gig-grey)", fontWeight: "700", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "1px" }}>Active Staff</p>
                </div>
            </div>
            
            <div className="card" style={{ padding: "30px", margin: 0, display: "flex", alignItems: "center", gap: "20px", position: "relative", overflow: "hidden" }}>
                <div style={{ width: "60px", height: "60px", background: "var(--gig-black)", borderRadius: "16px", display: "flex", justifyContent: "center", alignItems: "center", color: "var(--gig-yellow)", fontSize: "1.5rem" }}>
                    <i className="fa-solid fa-briefcase"></i>
                </div>
                <div>
                    <h2 style={{ margin: "0 0 5px 0", fontSize: "2rem", fontWeight: "900" }}>{clientList.length}</h2>
                    <p style={{ margin: 0, color: "var(--gig-grey)", fontWeight: "700", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "1px" }}>Registered Clients</p>
                </div>
                {pendingClientsCount > 0 && (
                    <div style={{position: "absolute", top: 0, right: 0, background: "var(--danger-red)", color: "white", padding: "5px 15px", borderBottomLeftRadius: "16px", fontSize: "0.75rem", fontWeight: "800", textTransform: "uppercase"}}>
                        {pendingClientsCount} Pending
                    </div>
                )}
            </div>
            
            <div className="card" style={{ padding: "30px", margin: 0, display: "flex", alignItems: "center", gap: "20px" }}>
                <div style={{ width: "60px", height: "60px", background: "var(--gig-black)", borderRadius: "16px", display: "flex", justifyContent: "center", alignItems: "center", color: "var(--gig-yellow)", fontSize: "1.5rem" }}>
                    <i className="fa-solid fa-comments"></i>
                </div>
                <div>
                    <h2 style={{ margin: "0 0 5px 0", fontSize: "2rem", fontWeight: "900" }}>{feedbackList.length}</h2>
                    <p style={{ margin: 0, color: "var(--gig-grey)", fontWeight: "700", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "1px" }}>Feedback Reports</p>
                </div>
            </div>
        </div>

        <div style={{display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "40px", flexWrap: "wrap", gap: "20px"}}>
          <div>
            <h1 style={{ margin: "0 0 5px 0", fontSize: "2.5rem", fontWeight: "900", letterSpacing: "-1px" }}>Master Control</h1>
            <p style={{ margin: 0, color: "var(--gig-grey)", fontWeight: "600", fontSize: "1.1rem" }}>System configuration and oversight.</p>
          </div>
          
          <div style={{display: "flex", gap: "15px", alignItems: "center"}}>
              <Link to="/staff" className="btn-primary" style={{ padding: "12px 30px", fontSize: "0.9rem" }}>
                Switch to Dispatch <i className="fa-solid fa-arrow-right-from-bracket"></i>
              </Link>
          </div>
        </div>

        <div className="tabs-container">
            <button className={`tab-pill ${activeTab === "Staff" ? "active" : ""}`} onClick={() => setActiveTab("Staff")}>
                <i className="fa-solid fa-users-gear" style={{marginRight: "8px"}}></i> Staff Accounts
            </button>
            
            <button className={`tab-pill ${activeTab === "Clients" ? "active" : ""}`} onClick={() => setActiveTab("Clients")} style={{position: "relative"}}>

                <i className="fa-solid fa-user-tie" style={{marginRight: "8px"}}></i> Registered Clients
                {pendingClientsCount > 0 && (
                    <span style={{ position: "absolute", top: "-5px", right: "-5px", background: "var(--danger-red)", color: "white", borderRadius: "50%", width: "22px", height: "22px", fontSize: "0.75rem", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "900", border: "2px solid var(--gig-white)" }}>
                        {pendingClientsCount}
                    </span>
                )}
            </button>
            
            <button className={`tab-pill ${activeTab === "Feedback" ? "active" : ""}`} onClick={() => setActiveTab("Feedback")}>
                <i className="fa-solid fa-comments" style={{marginRight: "8px"}}></i> Feedback Logs
            </button>
        </div>

        {!loading && activeTab === "Staff" && (
            <>
                <div className="card" style={{ marginBottom: "40px", backgroundColor: "var(--gig-white)", border: "2px dashed var(--gig-light-grey)", boxShadow: "none" }}>
                  <h3 style={{ margin: "0 0 20px 0", fontSize: "1.2rem", fontWeight: "800" }}><i className="fa-solid fa-user-plus" style={{color: "var(--gig-yellow)", marginRight: "8px"}}></i> Provision New Employee</h3>
                  <form onSubmit={handleAddStaff} style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "15px", alignItems: "end"}}>
                      <div>
                          <label style={{fontWeight: "700", fontSize: "0.85rem", color: "var(--gig-grey)", marginBottom: "8px", display: "block", textTransform: "uppercase"}}>First Name</label>
                          <input type="text" placeholder="John" value={newStaffFirstName} onChange={e => setNewStaffFirstName(e.target.value)} style={{background: "white"}}/>
                      </div>
                      <div>
                          <label style={{fontWeight: "700", fontSize: "0.85rem", color: "var(--gig-grey)", marginBottom: "8px", display: "block", textTransform: "uppercase"}}>Last Name</label>
                          <input type="text" placeholder="Doe" value={newStaffLastName} onChange={e => setNewStaffLastName(e.target.value)} style={{background: "white"}}/>
                      </div>
                      <div>
                          <label style={{fontWeight: "700", fontSize: "0.85rem", color: "var(--gig-grey)", marginBottom: "8px", display: "block", textTransform: "uppercase"}}>Username ID</label>
                          <input type="text" placeholder="dispatch_john" value={newStaffUser} onChange={e => setNewStaffUser(e.target.value)} style={{background: "white"}}/>
                      </div>
                      <div>
                          <label style={{fontWeight: "700", fontSize: "0.85rem", color: "var(--gig-grey)", marginBottom: "8px", display: "block", textTransform: "uppercase"}}>Access Key</label>
                          <div className="password-wrapper">
                              <input type={showPassword ? "text" : "password"} placeholder="••••••••" value={newStaffPass} onChange={e => setNewStaffPass(e.target.value)} style={{background: "white"}}/>
                              <i className={showPassword ? "fa-solid fa-eye-slash" : "fa-solid fa-eye"} onClick={() => setShowPassword(!showPassword)}></i>
                          </div>
                      </div>
                      <button type="submit" className="btn-primary" style={{height: "55px", padding: "0 20px"}}><i className="fa-solid fa-check"></i> AUTHORIZE</button>
                  </form>
                </div>

                <div className="admin-table-wrapper">
                  <table className="styled-table">
                    <thead><tr><th>First Name</th><th>Last Name</th><th>System ID</th><th>Active Portfolios Handled</th><th>Security</th></tr></thead>
                    <tbody>
                      {paginatedData.length === 0 ? <tr><td colSpan="5" style={{textAlign: "center", padding: "40px", fontWeight: "700", color: "var(--gig-grey)"}}>No staff records found matching "{globalSearch}".</td></tr> : null}
                      {paginatedData.map((staff) => (
                        <tr key={staff.id}>
                          <td style={{fontWeight: "800", fontSize: "1.1rem"}}>
                              <i className="fa-solid fa-user-tie" style={{color: "var(--gig-yellow)", marginRight: "8px"}}></i>
                              {staff.firstName || staff.name.split(' ')[0]}
                          </td>
                          <td style={{fontWeight: "800", fontSize: "1.1rem", color: "var(--gig-black)"}}>
                              {staff.lastName || staff.name.split(' ').slice(1).join(' ')}
                          </td>
                          <td style={{fontWeight: "600", color: "var(--gig-grey)"}}>
                              <i className="fa-solid fa-id-card" style={{marginRight: "6px", opacity: 0.7}}></i>
                              {staff.username}
                          </td>
                          <td style={{color: "var(--gig-black)", fontSize: "0.9rem", fontWeight: "600", lineHeight: "1.5"}}>
                              {staffCompanies[staff.username] ? staffCompanies[staff.username].join(', ') : <span style={{color: "var(--gig-grey)"}}>Awaiting Assignment</span>}
                              <span style={{ 
                                  background: "var(--gig-light-grey)", 
                                  color: "var(--gig-black)", 
                                  padding: "3px 10px", 
                                  borderRadius: "12px", 
                                  fontSize: "0.75rem", 
                                  fontWeight: "800", 
                                  marginLeft: "10px",
                                  display: "inline-block",
                                  whiteSpace: "nowrap"
                              }}>
                                  <i className="fa-solid fa-box-open" style={{marginRight: "4px", color: "var(--gig-grey)"}}></i>
                                  {staffWorkload[staff.username] || 0} Active Load
                              </span>
                          </td>
                          <td style={{width: "250px"}}>
                              <div style={{ display: "flex", gap: "8px" }}>
                                  <button className="action-btn" style={{background: "var(--gig-white)", border: "2px solid var(--gig-light-grey)", color: "var(--gig-black)"}} onClick={() => {setManageStaffModal(staff); setShowManagePassword(false);}}>
                                      <i className="fa-solid fa-pen"></i> MANAGE
                                  </button>
                                  <button className="btn-reject-outline" style={{padding: "10px", flex: 0.5}} onClick={() => { setStaffToRevoke(staff); setShowRevokeModal(true); }}>
                                      <i className="fa-solid fa-user-xmark"></i>
                                  </button>
                              </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
            </>
        )}

        {!loading && activeTab === "Clients" && (
            <div className="admin-table-wrapper">
              <table className="styled-table">
                <thead><tr><th>Corporate Entity</th><th>Registered Email</th><th>Communications</th><th>Account Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {paginatedData.length === 0 ? <tr><td colSpan="5" style={{textAlign: "center", padding: "40px", fontWeight: "700", color: "var(--gig-grey)"}}>No clients found matching "{globalSearch}".</td></tr> : null}
                  {paginatedData.map((client) => (
                    <tr key={client.id}>
                      <td style={{fontWeight: "800", fontSize: "1.1rem"}}>
                          <i className="fa-solid fa-building" style={{color: "var(--gig-yellow)", marginRight: "8px"}}></i>
                          {client.name}
                      </td>
                      <td style={{fontWeight: "600", color: "var(--gig-grey)"}}>
                          <i className="fa-solid fa-envelope" style={{marginRight: "8px", opacity: 0.7}}></i>
                          {client.email}
                      </td>
                      <td style={{fontWeight: "700"}}>
                        {client.contact ? (
                            <><i className="fa-solid fa-phone" style={{marginRight: "6px", color: "var(--gig-grey)"}}></i> {client.contact}</>
                        ) : (
                            <span style={{color: "var(--gig-light-grey)", fontStyle: "italic"}}>Not provided</span>
                        )}
                      </td>
                      <td>
                         <span className={`status-badge status-${(client.accountStatus || "approved").toLowerCase()}`}>
                            {client.accountStatus === "rejected" ? (
                                <><i className="fa-solid fa-ban" style={{marginRight: "5px"}}></i> Rejected</>
                            ) : client.accountStatus === "pending" ? (
                                <><i className="fa-solid fa-clock" style={{marginRight: "5px"}}></i> Pending</>
                            ) : (
                                <><i className="fa-solid fa-shield-check" style={{marginRight: "5px"}}></i> Verified</>
                            )}
                         </span>
                      </td>
                      <td style={{width: "250px"}}>
                         {client.accountStatus === "pending" ? (
                            <div style={{ display: "flex", gap: "8px" }}>
                                <button className="action-btn btn-accept" onClick={() => handleUpdateClientStatus(client.id, "approved")}>
                                    <i className="fa-solid fa-check" style={{marginRight: "4px"}}></i> Approve
                                </button>
                                <button className="action-btn btn-reject" onClick={() => handleUpdateClientStatus(client.id, "rejected")}>
                                    <i className="fa-solid fa-xmark" style={{marginRight: "4px"}}></i> Reject
                                </button>
                            </div>
                         ) : (
                            <button className="action-btn" style={{background: "var(--gig-white)", border: "2px solid var(--gig-light-grey)", color: "var(--gig-black)"}} onClick={() => {setManageClientModal(client); setShowManagePassword(false);}}>
                                <i className="fa-solid fa-pen"></i> MANAGE DETAILS
                            </button>
                         )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
        )}

        {!loading && activeTab === "Feedback" && (
             <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))", gap: "25px"}}>
               {paginatedData.length === 0 ? <p style={{gridColumn: "1/-1", textAlign: "center", padding: "40px", fontWeight: "700", color: "var(--gig-grey)", background: "white", borderRadius: "16px"}}>No feedback records matching "{globalSearch}".</p> : null}
               {paginatedData.map(f => (
                 <div key={f.id} className="card" style={{borderLeft: "6px solid var(--gig-yellow)", padding: "30px", margin: 0, display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative"}}>
                    
                    <button 
                        onClick={() => handleDeleteFeedback(f.id)} 
                        style={{position: "absolute", top: "20px", right: "20px", background: "none", border: "none", color: "var(--gig-light-grey)", cursor: "pointer", fontSize: "1.2rem", transition: "0.2s"}}
                        onMouseOver={(e) => e.target.style.color = "var(--danger-red)"}
                        onMouseOut={(e) => e.target.style.color = "var(--gig-light-grey)"}
                        title="Delete Feedback"
                    >
                        <i className="fa-solid fa-trash"></i>
                    </button>

                    <div style={{marginBottom: "20px", paddingRight: "30px"}}>
                        <i className="fa-solid fa-quote-left" style={{color: "var(--gig-light-grey)", fontSize: "2rem", marginBottom: "15px", display: "block"}}></i>
                        <p style={{fontWeight: "600", fontStyle: "italic", lineHeight: "1.6", color: "var(--gig-black)", fontSize: "1.05rem"}}>"{f.message}"</p>
                    </div>
                    <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", color: "var(--gig-grey)", fontSize: "0.85rem", fontWeight: "700", borderTop: "2px dashed var(--gig-light-grey)", paddingTop: "20px"}}>
                        <span style={{color: "var(--gig-black)"}}><i className="fa-solid fa-user-circle" style={{color: "var(--gig-yellow)", fontSize: "1.2rem", verticalAlign: "middle", marginRight: "5px"}}></i> {f.clientName}</span>
                        <span>{f.timestamp ? new Date(f.timestamp.seconds * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : "Unknown Date"}</span>
                    </div>
                 </div>
               ))}
             </div>
        )}

        {!loading && totalPages > 1 && (
            <div className="pagination-container">
                <button className="btn-outline" onClick={handlePrevPage} disabled={currentPage === 1}>
                    <i className="fa-solid fa-chevron-left"></i>
                </button>
                <span style={{fontWeight: "800", color: "var(--gig-black)", fontSize: "1rem"}}>Page {currentPage} out of {totalPages}</span>
                <button className="btn-outline" onClick={handleNextPage} disabled={currentPage === totalPages}>
                    <i className="fa-solid fa-chevron-right"></i>
                </button>
            </div>
        )}

        {/* --- REVOKE CONFIRMATION MODAL --- */}
        {showRevokeModal && (
            <div className="modal-overlay" onClick={() => { setShowRevokeModal(false); setStaffToRevoke(null); }}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ textAlign: "center", maxWidth: "420px", padding: "40px 30px" }}>
                    
                    <button 
                        type="button"
                        onClick={() => { setShowRevokeModal(false); setStaffToRevoke(null); }}
                        style={{ position: "absolute", top: "20px", right: "20px", background: "none", border: "none", fontSize: "1.2rem", color: "var(--gig-light-grey)", cursor: "pointer", transition: "color 0.2s" }}
                        onMouseOver={(e) => e.currentTarget.style.color = "var(--danger-red)"}
                        onMouseOut={(e) => e.currentTarget.style.color = "var(--gig-light-grey)"}
                    >
                        <i className="fa-solid fa-xmark"></i>
                    </button>

                    <div style={{ width: "70px", height: "70px", backgroundColor: "#ffeaea", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px auto", boxShadow: "0 10px 20px rgba(220, 53, 69, 0.15)" }}>
                        <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: "2rem", color: "#dc3545" }}></i>
                    </div>
                    
                    <h3 style={{ marginBottom: "15px", color: "var(--gig-black)", fontWeight: "900", fontSize: "1.5rem" }}>
                        Revoke Access
                    </h3>
                    
                    <p style={{ color: "var(--gig-grey)", marginBottom: "30px", lineHeight: "1.6", fontWeight: "600", fontSize: "0.95rem" }}>
                        Are you sure you want to completely revoke access for <span style={{ color: "var(--gig-black)", fontWeight: "800" }}>{staffToRevoke?.firstName || staffToRevoke?.name || "this user"}</span>? This action cannot be undone.
                    </p>
                    
                    <div style={{ display: "flex", gap: "15px" }}>
                        <button 
                            type="button"
                            onClick={() => { setShowRevokeModal(false); setStaffToRevoke(null); }} 
                            className="btn-outline"
                            style={{ flex: 1, padding: "12px", fontWeight: "800", borderRadius: "8px" }}
                        >
                            CANCEL
                        </button>
                        <button 
                            type="button"
                            onClick={confirmRevokeStaff} 
                            style={{ 
                                flex: 1, padding: "12px", background: "#dc3545", border: "none", 
                                color: "white", fontWeight: "800", borderRadius: "8px", 
                                cursor: "pointer", transition: "all 0.2s ease", 
                                boxShadow: "0 4px 10px rgba(220, 53, 69, 0.3)" 
                            }}
                            onMouseOver={(e) => { 
                                e.currentTarget.style.transform = "translateY(-2px)"; 
                                e.currentTarget.style.boxShadow = "0 6px 15px rgba(220, 53, 69, 0.4)"; 
                            }}
                            onMouseOut={(e) => { 
                                e.currentTarget.style.transform = "translateY(0)"; 
                                e.currentTarget.style.boxShadow = "0 4px 10px rgba(220, 53, 69, 0.3)"; 
                            }}
                        >
                            YES, REVOKE
                        </button>
                    </div>
                </div>
            </div>
        )}

      </main>
    </>
  );
}
export default Admin;