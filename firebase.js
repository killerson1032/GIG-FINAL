import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { collection, addDoc, query, where, getDocs, serverTimestamp, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";

// Structured Dictionary for Cascading Dropdowns
const PH_LOCATIONS = {
  "Batangas": ["Batangas City", "Lipa", "Tanauan", "Bauan", "San Pascual", "Santo Tomas"],
  "Bulacan": ["Malolos", "Meycauayan", "San Jose del Monte", "Bocaue", "Baliuag", "Marilao"],
  "Cavite": ["Bacoor", "Cavite City", "Dasmariñas", "Imus", "Tagaytay", "Trece Martires", "Carmona", "Silang"],
  "Cebu": ["Cebu City", "Carcar", "Danao", "Lapu-Lapu", "Mandaue", "Talisay", "Toledo", "Bogo", "Naga", "Consolacion", "Liloan", "Minglanilla"],
  "Davao del Sur": ["Davao City", "Digos", "Santa Cruz", "Bansalan"],
  "Iloilo": ["Iloilo City", "Passi", "Oton", "Pavia", "Santa Barbara"],
  "Laguna": ["Biñan", "Cabuyao", "Calamba", "San Pablo", "San Pedro", "Santa Rosa", "Los Baños"],
  "Metro Manila": ["Caloocan", "Las Piñas", "Makati", "Malabon", "Mandaluyong", "Manila", "Marikina", "Muntinlupa", "Navotas", "Parañaque", "Pasay", "Pasig", "Pateros", "Quezon City", "San Juan", "Taguig", "Valenzuela"],
  "Misamis Oriental": ["Cagayan de Oro", "Gingoog", "El Salvador", "Tagoloan"],
  "Negros Occidental": ["Bacolod", "Bago", "Cadiz", "Silay", "Talisay", "San Carlos", "Kabankalan"],
  "Pampanga": ["Angeles", "San Fernando", "Mabalacat", "Guagua", "Lubao", "Porac"],
  "Pangasinan": ["Alaminos", "Dagupan", "San Carlos", "Urdaneta", "Lingayen", "Calasiao"],
  "Rizal": ["Antipolo", "Cainta", "Taytay", "Binangonan", "San Mateo", "Angono", "Rodriguez"],
  "Zamboanga del Sur": ["Zamboanga City", "Pagadian"]
};

const PH_PROVINCES = Object.keys(PH_LOCATIONS).sort();

function Home() {
  const navigate = useNavigate();
  
  const [clientUser, setClientUser] = useState(() => {
    try {
        const saved = sessionStorage.getItem("clientUser");
        return saved ? JSON.parse(saved) : null;
    } catch(e) {
        sessionStorage.removeItem("clientUser");
        return null;
    }
  });

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAuthOverlay, setShowAuthOverlay] = useState(false);
  const [showRecent, setShowRecent] = useState(false);

  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showPendingApprovalModal, setShowPendingApprovalModal] = useState(false); 
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  
  const [authMode, setAuthMode] = useState("login"); 
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authContact, setAuthContact] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState(""); 
  
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1); 
  const itemsPerPage = 5; 

  const [companyName, setCompanyName] = useState(clientUser?.name || "");
  const [contactNo, setContactNo] = useState(clientUser?.contact || "");
  
  const [supplierCorpName, setSupplierCorpName] = useState("");
  const [supplierFirstName, setSupplierFirstName] = useState("");
  const [supplierLastName, setSupplierLastName] = useState("");
  const [supplierContact, setSupplierContact] = useState("");
  const [supplierPhone, setSupplierPhone] = useState("");
  
  const [originProv, setOriginProv] = useState("");
  const [originCity, setOriginCity] = useState("");
  const [originExact, setOriginExact] = useState("");
  
  const [destProv, setDestProv] = useState("");
  const [destCity, setDestCity] = useState("");
  const [destExact, setDestExact] = useState("");

  
  const [refNo, setRefNo] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [additionalInfo, setAdditionalInfo] = useState("");

  const [loading, setLoading] = useState(false);
  const [trackInput, setTrackInput] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errors, setErrors] = useState({});

  const [toast, setToast] = useState({ message: "", type: "" });
  const [clientTransactions, setClientTransactions] = useState([]);
  
  
  const recentShipments = (clientTransactions || []).slice(0, 5); 
  
  const [showNotifications, setShowNotifications] = useState(false);
  const [copied, setCopied] = useState(false);

  const toastTimeoutRef = useRef(null);
  const dateInputRef = useRef(null);

  const [notifications, setNotifications] = useState(() => {
    try {
      const savedUser = sessionStorage.getItem("clientUser");
      if (savedUser) {
         const parsedUser = JSON.parse(savedUser);
         const savedNotifs = localStorage.getItem(`gig_notifs_${parsedUser.email}`);
         if (savedNotifs) {
             let parsed = JSON.parse(savedNotifs);
             parsed = parsed.map(n => ({...n, timestamp: n.timestamp || 0}));
             return parsed.sort((a, b) => b.timestamp - a.timestamp);
         }
      }
    } catch (e) {
      console.error("Error loading notifications", e);
    }
    return [];
  });

  useEffect(() => {
    if (clientUser && clientUser.email) {
      localStorage.setItem(`gig_notifs_${clientUser.email}`, JSON.stringify(notifications));
    }
  }, [notifications, clientUser]);

  const handleBtnEnter = (e) => {
    if (!e.currentTarget.disabled) {
        e.currentTarget.style.backgroundColor = "var(--gig-yellow)";
        e.currentTarget.style.color = "var(--gig-black)";
        e.currentTarget.style.boxShadow = "0 8px 20px rgba(243, 182, 31, 0.4)";
    }
  };

  const handleBtnLeave = (e) => {
    if (!e.currentTarget.disabled) {
        e.currentTarget.style.backgroundColor = "var(--gig-black)";
        e.currentTarget.style.color = "var(--gig-white)";
        e.currentTarget.style.boxShadow = "none";
    }
  };

  useEffect(() => {
    const isAnyModalOpen = isMenuOpen || showAuthOverlay || showFeedbackModal || showSuccessModal || showLogoutModal || showHistoryModal || showPendingApprovalModal;
    if (isAnyModalOpen) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isMenuOpen, showAuthOverlay, showFeedbackModal, showSuccessModal, showLogoutModal, showHistoryModal, showPendingApprovalModal]);

  useEffect(() => {
    if (toast.message) {
      const timer = setTimeout(() => setToast({ message: "", type: "" }), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast.message]);

  useEffect(() => {
      if (!clientUser) return;

      const q = query(collection(db, "bookings"), where("distributorEmail", "==", clientUser.email.toLowerCase()));
      const unsubscribe = onSnapshot(q, (snapshot) => {
          const txs = [];
          
          snapshot.docChanges().forEach((change) => {
              if (change.type === "modified") {
                  const data = change.doc.data();
                  const now = new Date();
                  const formattedDate = now.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute:'2-digit' });
                  
                  const newNotif = {
                      id: Date.now() + Math.random(),
                      message: `Shipment ${data.referenceNo} was updated by dispatch. Status: ${data.status}`,
                      time: formattedDate,
                      timestamp: now.getTime()
                  };
                  
                  setNotifications(prev => {
                      const updated = [newNotif, ...prev];
                      return updated.sort((a, b) => b.timestamp - a.timestamp);
                  });
              }
          });

          snapshot.forEach(doc => {
              txs.push({id: doc.id, ...doc.data()});
          });
          
          txs.sort((a,b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
          setClientTransactions(txs);
      });

      return () => unsubscribe();
  }, [clientUser]);

  const handleClientAuth = async (e) => {
    e.preventDefault(); 
    setToast({ message: "", type: "" }); 
    setAuthError(""); 
    
    const sanitizedEmail = authEmail.toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!emailRegex.test(sanitizedEmail)) return setAuthError("Please enter a standard email address.");
    
    if (authMode === "register") {
      if (authPassword.length < 8) return setAuthError("Security requirement: Password must be at least 8 characters long.");
      if (authName.trim().length < 2) return setAuthError("Please enter your complete corporate or entity name.");
      const contactRegex = /^[\d\s+\-]{7,15}$/;
      if (!contactRegex.test(authContact)) return setAuthError("Please enter a valid contact number (e.g., 0912 345 6789).");
    }

    setLoading(true);
    
    try {
      if (authMode === "register") {
        const emailCheckQ = query(collection(db, "clients"), where("email", "==", sanitizedEmail));
        const emailCheckSnap = await getDocs(emailCheckQ);
        
        if (!emailCheckSnap.empty) {
            setAuthError("Email has already been registered. Please log in instead.");
            setLoading(false);
            return;
        }

        await addDoc(collection(db, "clients"), { 
            name: authName, 
            email: sanitizedEmail, 
            password: authPassword, 
            contact: authContact, 
            accountStatus: "pending",
            timestamp: serverTimestamp() 
        });
        
        setShowAuthOverlay(false);
        setAuthName(""); setAuthEmail(""); setAuthPassword(""); setAuthContact("");
        setShowPendingApprovalModal(true); 
        
      } else if (authMode === "login") {
        const q = query(collection(db, "clients"), where("email", "==", sanitizedEmail), where("password", "==", authPassword));
        const snap = await getDocs(q);
        
        if (!snap.empty) {
          const data = snap.docs[0].data();
          
          if (data.accountStatus === "pending") {
              setAuthError("Your account is still in approval by the admin. Contact the office for details.");
              setLoading(false);
              return;
          }
          if (data.accountStatus === "rejected") {
              setAuthError("Your account registration was rejected by the administration.");
              setLoading(false);
              return;
          }

          const loggedUser = { name: data.name, email: data.email, contact: data.contact, accountStatus: data.accountStatus };
          sessionStorage.setItem("clientUser", JSON.stringify(loggedUser));
          setClientUser(loggedUser); setCompanyName(loggedUser.name); setContactNo(loggedUser.contact);
          
          setShowAuthOverlay(false);
          setAuthEmail(""); setAuthPassword("");
          setToast({ message: "Authorization successful.", type: "success" });
        } else { 
          setAuthError("Authorization failed: Incorrect email or access key."); 
        }
      }
    } catch (error) {
      setAuthError("Connection error: Unable to contact authentication servers.");
    }
    setLoading(false);
  };

  const handleClientLogout = () => {
    sessionStorage.removeItem("clientUser");
    window.location.reload();
  };

  const handleTrack = (e) => {
    e.preventDefault();
    if (trackInput.trim()) navigate(`/tracking?ref=${trackInput.trim().toUpperCase()}`);
  };

  const handleCopyRef = () => {
      navigator.clipboard.writeText(refNo);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000); 
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if(!feedback.trim()) return;
    setLoading(true);
    try {
      await addDoc(collection(db, "feedback"), { message: feedback, clientName: clientUser?.name || "Guest Visitor", timestamp: serverTimestamp() });
      setFeedback(""); 
      setShowFeedbackModal(false);
      setToast({ message: "Thank you! Your feedback has been submitted.", type: "success" });
    } catch(err) { 
      setToast({ message: "Error sending feedback.", type: "error" }); 
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); 
    setToast({ message: "", type: "" }); 
    
    const newErrors = {};
    if (!bookingDate) newErrors.bookingDate = true; 
    if (!companyName) newErrors.companyName = true;
    if (!contactNo) newErrors.contactNo = true;
    
    if (!originProv) newErrors.originProv = true;
    if (!originCity) newErrors.originCity = true;
    if (!originExact) newErrors.originExact = true;
    
    if (!destProv) newErrors.destProv = true;
    if (!destCity) newErrors.destCity = true;
    if (!destExact) newErrors.destExact = true;

    if (!supplierCorpName) newErrors.supplierCorpName = true;
    if (!supplierFirstName) newErrors.supplierFirstName = true;
    if (!supplierLastName) newErrors.supplierLastName = true;
    if (!supplierContact) newErrors.supplierContact = true;

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return setToast({ message: "Please complete all highlighted fields.", type: "error" });
    }

    setLoading(true);
    
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const autoGeneratedRef = `GIG-${Array.from({length:4}, ()=>chars.charAt(Math.floor(Math.random()*chars.length))).join('')}-${Array.from({length:3}, ()=>chars.charAt(Math.floor(Math.random()*chars.length))).join('')}`;
    
    setRefNo(autoGeneratedRef);

    const combinedLoadArea = `${originExact}, ${originCity}, ${originProv}`;
    const combinedUnloadArea = `${destExact}, ${destCity}, ${destProv}`;

    try {
      await addDoc(collection(db, "bookings"), {
        referenceNo: autoGeneratedRef,
        bookingDate,
        
        companyName, 
        contactNumber: contactNo,
        distributorEmail: clientUser?.email?.toLowerCase() || "Manual", 
        
        supplierCorpName,
        supplierFirstName,
        supplierLastName,
        supplierContact,
        supplierPhone,
        
        loadedArea: combinedLoadArea, 
        unloadedArea: combinedUnloadArea, 
        
        additionalInfo, 
        status: "Pending", 
        timestamp: serverTimestamp()
      });
      setLoading(false); 
      setShowSuccessModal(true);
    } catch (err) { 
      setLoading(false); 
      setToast({ message: "Error saving to database.", type: "error" }); 
    }
  };

  return (
    <>
      {toast.message && (
        <div className={`toast-message ${toast.type}`}>
          <i className={toast.type === "error" ? "fa-solid fa-circle-exclamation" : "fa-solid fa-circle-check"}></i>
          <span>{toast.message}</span>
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
           <p style={{marginTop: "30px", fontWeight: "800", color: "var(--gig-black)", letterSpacing: "2px", textTransform: "uppercase"}}>Processing...</p>
        </div>
      )}

      {showPendingApprovalModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{borderTop: "8px solid var(--gig-yellow)"}}>
            <div style={{width: "80px", height: "80px", background: "var(--gig-white)", borderRadius: "50%", display: "flex", justifyContent: "center", alignItems: "center", margin: "0 auto 20px"}}>
               <i className="fa-solid fa-user-clock" style={{color: "var(--gig-black)", fontSize: "2.5rem"}}></i>
            </div>
            <h2 style={{fontSize: "2rem", marginBottom: "15px"}}>Registration Pending</h2>
            <p style={{color: "var(--gig-black)", fontWeight: "700", marginBottom: "20px", fontSize: "1.1rem", lineHeight: "1.6"}}>
               Please wait within this day to be approved by the admin. 
            </p>
            <p style={{color: "var(--gig-grey)", marginBottom: "30px", fontSize: "0.95rem", lineHeight: "1.6"}}>
               Else, contact the office to approve immediately. You will not be able to deploy assets until verification is complete.
            </p>
            <button 
               onClick={() => setShowPendingApprovalModal(false)} 
               style={{width: "100%", padding: "20px", fontSize: "1rem", backgroundColor: "var(--gig-black)", color: "var(--gig-white)", border: "none", borderRadius: "50px", fontWeight: "800", letterSpacing: "1px", cursor: "pointer", transition: "all 0.3s ease"}}
               onMouseEnter={handleBtnEnter}
               onMouseLeave={handleBtnLeave}
            >
                UNDERSTOOD
            </button>
          </div>
        </div>
      )}

      {showSuccessModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{width: "80px", height: "80px", background: "var(--gig-yellow)", borderRadius: "50%", display: "flex", justifyContent: "center", alignItems: "center", margin: "0 auto 30px"}}>
               <i className="fa-solid fa-check" style={{color: "var(--gig-black)", fontSize: "2.5rem"}}></i>
            </div>
            <h2 style={{fontSize: "2.2rem"}}>Shipment Secured</h2>
            <p style={{color: "var(--gig-grey)", marginBottom: "30px", lineHeight: "1.6"}}>Your logistics request has been instantly routed to our dispatch center.</p>
            
            <div style={{backgroundColor: "var(--gig-white)", padding: "30px", borderRadius: "20px", marginBottom: "30px", position: "relative"}}>
              <p style={{fontSize: "0.8rem", fontWeight: "800", color: "var(--gig-grey)", textTransform: "uppercase", letterSpacing: "2px", marginBottom: "10px"}}>Tracking ID</p>
              <h2 style={{margin: 0, letterSpacing: "3px", color: "var(--gig-black)", fontSize: "2.8rem"}}>{refNo}</h2>
              
              <button 
                  onClick={handleCopyRef} 
                  style={{
                      marginTop: "15px", padding: "10px 25px", borderRadius: "50px", border: "none", 
                      backgroundColor: copied ? "var(--success-green)" : "var(--gig-black)", 
                      color: "var(--gig-card-white)", fontWeight: "700", cursor: "pointer", 
                      transition: "0.3s", display: "inline-flex", alignItems: "center", gap: "8px"
                  }}
              >
                  {copied ? <><i className="fa-solid fa-check-double"></i> Copied</> : <><i className="fa-regular fa-copy"></i> Copy ID</>}
              </button>
            </div>
            <button 
               onClick={() => window.location.reload()} 
               style={{width: "100%", padding: "20px", fontSize: "1rem", backgroundColor: "var(--gig-black)", color: "var(--gig-white)", border: "none", borderRadius: "50px", fontWeight: "800", letterSpacing: "1px", cursor: "pointer", transition: "all 0.3s ease"}}
               onMouseEnter={handleBtnEnter}
               onMouseLeave={handleBtnLeave}
            >
                RETURN TO DASHBOARD
            </button>
          </div>
        </div>
      )}

      {showFeedbackModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{padding: "50px 40px"}}>
             <h2>Client Feedback</h2>
             <p style={{color: "var(--gig-grey)", marginBottom: "30px"}}>Your insights drive our excellence.</p>
             <form onSubmit={handleFeedbackSubmit}>
                <textarea rows="5" required placeholder="How was your experience?" value={feedback} onChange={(e) => setFeedback(e.target.value)} style={{marginBottom: "25px", resize: "none"}}></textarea>
                <div style={{display: "flex", gap: "15px"}}>
                   <button 
                     type="submit" 
                     style={{flex: 1, padding: "15px", fontSize: "1rem", backgroundColor: "var(--gig-black)", color: "var(--gig-white)", border: "none", borderRadius: "12px", fontWeight: "800", cursor: "pointer", transition: "all 0.3s ease"}}
                     onMouseEnter={handleBtnEnter}
                     onMouseLeave={handleBtnLeave}
                   >
                     SUBMIT
                   </button>
                   <button type="button" className="btn-outline" style={{flex: 1}} onClick={() => setShowFeedbackModal(false)}>CLOSE</button>
                </div>
             </form>
          </div>
        </div>
      )}

      <div className={`menu-drawer ${isMenuOpen ? 'open' : ''}`}>
         <div className="menu-header">
            <h2 style={{margin: 0, fontWeight: "900", fontSize: "1.8rem"}}><i className="fa-solid fa-layer-group" style={{color: "var(--gig-yellow)"}}></i> GIG</h2>
            <button className="close-btn" onClick={() => setIsMenuOpen(false)}><i className="fa-solid fa-xmark"></i></button>
         </div>
         <div className="menu-links" style={{ flex: 1 }}>
            <a href="#" onClick={(e)=>{e.preventDefault(); setIsMenuOpen(false); window.scrollTo(0,0);}} className="menu-link">
                <i className="fa-solid fa-house"></i> Overview
            </a>
            
            <a href="#booking-section" onClick={() => setIsMenuOpen(false)} className="menu-link">
                <i className="fa-solid fa-box-open"></i> Dispatch Freight
            </a>
            
            {clientUser && (
                <a 
                    href="#" 
                    onClick={(e) => { e.preventDefault(); setShowHistoryModal(true); setIsMenuOpen(false); }} 
                    className="menu-link"
                >
                    <i className="fa-solid fa-clock-rotate-left"></i> My History
                </a>
            )}
            
            <Link to="/login" className="menu-link">
                <i className="fa-solid fa-id-badge"></i> Employee Access
            </Link>
        </div>

        {clientUser && (
            <div className="menu-footer" style={{ marginTop: "auto", padding: "20px", borderTop: "1px solid rgba(0,0,0,0.05)" }}>
                <button 
                    onClick={() => { setShowLogoutModal(true); setIsMenuOpen(false); }} 
                    className="menu-link" 
                    style={{width: "100%", cursor: "pointer", background: "none", border: "none", textAlign: "left", fontSize: "inherit", padding: "12px 0", color: "#ef4444", fontWeight: "600", transition: "all 0.2s ease-in-out"}}
                    onMouseEnter={(e) => { e.currentTarget.style.color = "#dc2626"; e.currentTarget.querySelector('i').style.color = "#dc2626"; e.currentTarget.style.transform = "translateX(5px)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = "#ef4444"; e.currentTarget.querySelector('i').style.color = "#ef4444"; e.currentTarget.style.transform = "translateX(0)"; }}
                >
                    <i className="fa-solid fa-arrow-right-from-bracket" style={{ color: "#ef4444", marginRight: "8px", transition: "color 0.2s ease-in-out" }}></i> Log Out
                </button>
            </div>
        )}
      </div>
      {isMenuOpen && <div className="modal-overlay" style={{background: "rgba(248, 247, 247, 0.8)"}} onClick={() => setIsMenuOpen(false)}></div>}

      <header>
        <div style={{display: "flex", alignItems: "center", gap: "40px"}}>
           <button className="menu-btn" onClick={() => setIsMenuOpen(true)}>
              <i className="fa-solid fa-bars"></i>
           </button>
           <div className="logo">
              <Link to="/"><h2>GIG<span style={{color: "var(--gig-yellow)"}}>.</span>LOGISTICS</h2></Link>
           </div>
        </div>
        
        <form className="track-trace" onSubmit={handleTrack}>
          <i className="fa-solid fa-crosshairs"></i>
          <input type="text" placeholder="Enter Ref ID..." value={trackInput} onChange={(e) => setTrackInput(e.target.value.toUpperCase())} />
          
          <button 
             type="submit" 
             style={{ 
                 backgroundColor: "var(--gig-black)", 
                 color: "var(--gig-white)", 
                 border: "none", 
                 padding: "12px 28px", 
                 borderRadius: "50px", 
                 fontWeight: "800", 
                 letterSpacing: "1px", 
                 cursor: "pointer", 
                 transition: "all 0.3s ease",
                 margin: "4px" 
             }}
             onMouseEnter={handleBtnEnter}
             onMouseLeave={handleBtnLeave}
          >
             LOCATE
          </button>
        </form>

        <div className="header-actions">
          {clientUser ? (
             <div style={{display: 'flex', alignItems: 'center', gap: '20px'}}>
                 <div style={{position: "relative"}}>
                     <button className="menu-btn" onClick={() => setShowNotifications(!showNotifications)} style={{position: "relative", background: "none", border: "none"}}>
                         <i className="fa-solid fa-bell"></i>
                         {notifications.length > 0 && <span className="notif-badge">{notifications.length}</span>}
                     </button>
                     
                     {showNotifications && (
                         <div className="notif-dropdown">
                             <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px", borderBottom: "1px solid var(--gig-light-grey)", paddingBottom: "15px"}}>
                                 <h4 style={{margin: 0, fontSize: "1.1rem", fontWeight: "800"}}>Notifications</h4>
                                 {notifications.length > 0 && (
                                     <button onClick={() => {setNotifications([]); setShowNotifications(false);}} style={{background: "none", border: "none", color: "var(--danger-red)", fontWeight: "700", cursor: "pointer", fontSize: "0.85rem", transition: "0.2s"}}>Clear All</button>
                                 )}
                             </div>
                             <div className="notif-list-container" style={{maxHeight: "300px", overflowY: "auto", paddingRight: "5px"}}>
                                 {notifications.length === 0 ? (
                                     <p style={{color: "var(--gig-grey)", textAlign: "center", fontSize: "0.9rem", margin: "20px 0", fontWeight: "600"}}>No new alerts.</p>
                                 ) : (
                                     notifications.map(n => (
                                         <div key={n.id} style={{padding: "15px", backgroundColor: n.urgent ? "#FDEDEC" : "var(--gig-white)", borderRadius: "12px", marginBottom: "10px", border: n.urgent ? "1px solid rgba(231, 76, 60, 0.3)" : "1px solid var(--gig-light-grey)"}}>
                                             <p style={{margin: "0 0 8px 0", fontSize: "0.9rem", fontWeight: "700", color: n.urgent ? "var(--danger-red)" : "var(--gig-black)", lineHeight: "1.4"}}>
                                                {n.urgent && <i className="fa-solid fa-triangle-exclamation" style={{marginRight: "5px"}}></i>}
                                                {n.message}
                                             </p>
                                             <p style={{margin: 0, fontSize: "0.75rem", color: "var(--gig-grey)", fontWeight: "700"}}><i className="fa-regular fa-clock" style={{color: n.urgent ? "var(--danger-red)" : "var(--gig-yellow)"}}></i> {n.time}</p>
                                         </div>
                                     ))
                                 )}
                             </div>
                         </div>
                     )}
                 </div>

                 <div style={{position: "relative"}}>
                    <button onClick={() => setShowProfileDropdown(!showProfileDropdown)} style={{background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center"}}>
                        <i className="fa-solid fa-circle-user" style={{color: "var(--gig-yellow)", fontSize: "1.6rem", marginRight: "8px"}}></i>
                        <span style={{color: "var(--gig-black)", fontWeight: "700", fontSize: "1rem"}}>{clientUser.name.split(" ")[0]}</span>
                        <i className="fa-solid fa-chevron-down" style={{color: "var(--gig-grey)", fontSize: "0.75rem", marginLeft: "8px"}}></i>
                    </button>

                    {showProfileDropdown && (
                        <div className="profile-dropdown">
                            <div style={{borderBottom: "1px solid var(--gig-light-grey)", paddingBottom: "15px", marginBottom: "15px"}}>
                                <h4 style={{margin: "0 0 5px 0", fontSize: "1.1rem", fontWeight: "900", color: "var(--gig-black)"}}>{clientUser.name}</h4>
                                <p style={{margin: 0, fontSize: "0.85rem", color: "var(--gig-grey)", fontWeight: "600"}}>{clientUser.email}</p>
                            </div>
                            <div style={{marginBottom: "15px"}}>
                                <p style={{margin: "0 0 8px 0", fontSize: "0.85rem", color: "var(--gig-black)", fontWeight: "700"}}><i className="fa-solid fa-phone" style={{color: "var(--gig-yellow)", width: "20px"}}></i> {clientUser.contact}</p>
                                <p style={{margin: 0, fontSize: "0.85rem", color: "var(--gig-black)", fontWeight: "700"}}><i className="fa-solid fa-shield-check" style={{color: "var(--success-green)", width: "20px"}}></i> Status: <span style={{textTransform: "capitalize"}}>{clientUser.accountStatus}</span></p>
                            </div>
                            <button onClick={() => {setShowProfileDropdown(false); setShowLogoutModal(true);}} style={{width: "100%", padding: "10px", borderRadius: "8px", backgroundColor: "#FDEDEC", color: "var(--danger-red)", border: "1px solid rgba(231, 76, 60, 0.2)", fontWeight: "800", cursor: "pointer", transition: "0.2s"}}>
                                <i className="fa-solid fa-arrow-right-from-bracket"></i> LOG OUT
                            </button>
                        </div>
                    )}
                </div>
             </div>
          ) : (
             <button 
                 onClick={() => { 
                     setShowAuthOverlay(true); 
                 }}
                 style={{
                     background: "var(--gig-black)", 
                     color: "var(--gig-white)", 
                     border: "none", 
                     padding: "12px 28px", 
                     fontSize: "1.1rem",   
                     borderRadius: "50px", 
                     fontWeight: "700", 
                     cursor: "pointer", 
                     display: "inline-flex", 
                     alignItems: "center", 
                     gap: "10px",          
                     transition: "all 0.2s ease-in-out"
                 }}
                 onMouseEnter={(e) => { 
                     e.currentTarget.style.color = "var(--gig-black)"; 
                     e.currentTarget.style.background = "var(--gig-yellow)"; 
                     e.currentTarget.style.transform = "translateY(-2px)";
                 }}
                 onMouseLeave={(e) => { 
                     e.currentTarget.style.color = "var(--gig-white)"; 
                     e.currentTarget.style.background = "var(--gig-black)"; 
                     e.currentTarget.style.transform = "translateY(0)";
                 }}
          >
                 <i className="fa-solid fa-right-to-bracket" style={{ fontSize: "1.2rem" }}></i> Log In
             </button>
          )}
        </div>
      </header>

      <section className="hero">
        <div style={{maxWidth: "1000px", margin: "0 auto", textAlign: "center"}}>
          <h1>Precision at Scale.</h1>
          <p style={{fontSize: "1.3rem", margin: "0 auto 50px", maxWidth: "700px", lineHeight: "1.8"}}>Bridging the gap between your assets and their destination with uncompromising security and real-time visibility.</p>
          
          <button 
             style={{ 
                 padding: "22px 60px", 
                 fontSize: "1.1rem", 
                 margin: "0 auto", 
                 backgroundColor: "var(--gig-yellow)", 
                 color: "var(--gig-black)",            
                 border: "none", 
                 borderRadius: "50px", 
                 fontWeight: "800", 
                 letterSpacing: "1px", 
                 cursor: "pointer", 
                 transition: "all 0.3s ease" 
             }} 
             onClick={() => document.getElementById('booking-section').scrollIntoView({behavior: 'smooth'})}
             onMouseEnter={(e) => { 
                 e.currentTarget.style.backgroundColor = "var(--gig-black)"; 
                 e.currentTarget.style.color = "var(--gig-yellow)";
                 e.currentTarget.style.transform = "translateY(-3px)";
             }}
             onMouseLeave={(e) => { 
                 e.currentTarget.style.backgroundColor = "var(--gig-yellow)"; 
                 e.currentTarget.style.color = "var(--gig-black)"; 
                 e.currentTarget.style.transform = "translateY(0)";
             }}
          >
            {clientUser ? " DISPATCH" : "DISPATCH / LOGIN"}
          </button>
        </div>
      </section>

      <section className="features-section">
         <h2 style={{fontSize: "3rem", color: "var(--gig-black)", marginBottom: "80px", fontWeight: "900", letterSpacing: "-1px"}}>The GIG Standard.</h2>
         <div className="features-grid">
            
            <div className="feature-card" style={{ cursor: "default", boxShadow: "0 20px 40px rgba(0,0,0,0.08)", transform: "translateY(-5px)" }}>
               <div className="feature-icon-wrapper" style={{ backgroundColor: "var(--gig-yellow)", color: "var(--gig-black)" }}>
                  <i className="fa-solid fa-satellite-dish feature-icon" style={{ color: "var(--gig-black)" }}></i>
               </div>
               <h3 style={{fontSize: "1.5rem", marginBottom: "15px"}}>Live Telemetry</h3>
               <p style={{color: "var(--gig-grey)", lineHeight: "1.7", fontWeight: "500"}}>Pinpoint accuracy from the moment of dispatch until final offloading.</p>
            </div>
            
            <div className="feature-card" style={{ cursor: "default", boxShadow: "0 20px 40px rgba(0,0,0,0.08)", transform: "translateY(-5px)" }}>
               <div className="feature-icon-wrapper" style={{ backgroundColor: "var(--gig-yellow)", color: "var(--gig-black)" }}>
                  <i className="fa-solid fa-vault feature-icon" style={{ color: "var(--gig-black)" }}></i>
               </div>
               <h3 style={{fontSize: "1.5rem", marginBottom: "15px"}}>Armored Transit</h3>
               <p style={{color: "var(--gig-grey)", lineHeight: "1.7", fontWeight: "500"}}>Military-grade protocols ensuring your cargo remains untampered.</p>
            </div>
            
            <div className="feature-card" style={{ cursor: "default", boxShadow: "0 20px 40px rgba(0,0,0,0.08)", transform: "translateY(-5px)" }}>
               <div className="feature-icon-wrapper" style={{ backgroundColor: "var(--gig-yellow)", color: "var(--gig-black)" }}>
                  <i className="fa-solid fa-user-tie feature-icon" style={{ color: "var(--gig-black)" }}></i>
               </div>
               <h3 style={{fontSize: "1.5rem", marginBottom: "15px"}}>Elite Dispatch</h3>
               <p style={{color: "var(--gig-grey)", lineHeight: "1.7", fontWeight: "500"}}>Managed directly by seasoned logistics professionals, 24/7.</p>
            </div>

         </div>
      </section>

      <section className="booking-container" id="booking-section" style={{ overflowX: "hidden" }}>

    {/* --- ADD THIS MISSING TITLE BLOCK BACK IN --- */}
    <div className="section-title" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px', marginBottom: '30px' }}>
        <h2>Initiate Transport</h2>
        <div className="underline"></div>

        {/* TOGGLE BUTTON - Only visible to verified, logged-in clients */}
        {clientUser && clientUser.accountStatus !== "pending" && (
        <button 
            type="button"
            onClick={() => setShowRecent(!showRecent)}
            style={{
                marginTop: "10px",
                padding: "12px 24px",
                backgroundColor: showRecent ? "var(--gig-black)" : "var(--gig-yellow)",
                color: showRecent ? "var(--gig-white)" : "var(--gig-black)",
                border: "none",
                borderRadius: "50px",
                fontWeight: "800",
                letterSpacing: "0.5px",
                cursor: "pointer",
                transition: "all 0.3s ease",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                boxShadow: "0 10px 20px rgba(0,0,0,0.1)"
            }}
        >
            <i className={`fa-solid ${showRecent ? 'fa-eye-slash' : 'fa-clock-rotate-left'}`}></i> 
            {showRecent ? "HIDE RECENT" : "VIEW RECENT DISPATCHES"}
        </button>
        )}
    </div>
    {/* --- END OF TITLE BLOCK --- */}

    {/* A flex container wrapping your form goes here... */}

        {/* FLEX CONTAINER FOR SLIDE & SPLIT */}
        <div style={{ 
            display: "flex", 
            justifyContent: "center", 
            alignItems: "flex-start",
            width: "100%", 
            maxWidth: showRecent ? "1200px" : "800px", // Expands when toggled
            margin: "0 auto",
            gap: "30px",
            flexWrap: "wrap", // Ensures it stacks on mobile screens automatically
            transition: "max-width 0.6s cubic-bezier(0.4, 0, 0.2, 1)"
        }}>

          {/* LEFT SIDE: BOOKING FORM */}
          <div className="booking-wrapper" style={{ 
              position: "relative", 
              flex: showRecent ? "1 1 55%" : "1 1 100%", // Dynamically changes width ratio
              minWidth: "320px",
              margin: 0,
              transition: "flex 0.6s cubic-bezier(0.4, 0, 0.2, 1)"
          }}>
            
            {/* YOUR EXACT AUTH OVERLAY CODE - UNCHANGED */}
            {!clientUser && !showAuthOverlay && (
               <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", zIndex: 5, cursor: "pointer", borderRadius: "24px", display: "flex", justifyContent: "center", alignItems: "center" }} onClick={() => setShowAuthOverlay(true)}>
                   <div style={{ backgroundColor: "var(--gig-black)", color: "var(--gig-white)", padding: "15px 35px", borderRadius: "50px", display: "flex", alignItems: "center", gap: "12px", boxShadow: "0 15px 35px rgba(0,0,0,0.2)", transition: "0.3s" }}>
                       <i className="fa-solid fa-lock" style={{ color: "var(--gig-white)", fontSize: "1.2rem" }}></i>
                       <span style={{ fontWeight: "800", letterSpacing: "1px", fontSize: "0.95rem" }}>AUTHORIZATION REQUIRED TO DEPLOY</span>
                   </div>
               </div>
            )}

            {!clientUser && showAuthOverlay && (
                <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(248, 247, 247, 0.6)", backdropFilter: "blur(15px)", zIndex: 1000, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "40px" }} onClick={() => setShowAuthOverlay(false)} >
                   <div style={{backgroundColor: "var(--gig-card-white)", padding: "60px 50px", borderRadius: "24px", boxShadow: "0 30px 60px rgba(0,0,0,0.1)", width: "100%", maxWidth: "450px", textAlign: "center", position: "relative"}} onClick={(e) => e.stopPropagation()}>
                       <button onClick={() => setShowAuthOverlay(false)} onMouseEnter={(e) => e.currentTarget.style.color = "var(--danger-red)"} onMouseLeave={(e) => e.currentTarget.style.color = "var(--gig-grey)"} style={{position: "absolute", top: "25px", right: "25px", background: "none", border: "none", fontSize: "1.5rem", color: "var(--gig-grey)", cursor: "pointer", transition: "color 0.2s ease-in-out" }}>
                         <i className="fa-solid fa-xmark"></i>
                       </button>

                       <div style={{width: "60px", height: "60px", background: "var(--gig-white)", borderRadius: "50%", display: "flex", justifyContent: "center", alignItems: "center", margin: "0 auto 20px"}}>
                           <i className="fa-solid fa-fingerprint" style={{color: "var(--gig-black)", fontSize: "1.8rem"}}></i>
                       </div>
                       <h2 style={{marginBottom: "30px", fontSize: "1.8rem"}}>Client Verification</h2>
                       
                       <div style={{display: "flex", gap: "10px", marginBottom: "30px", background: "var(--gig-white)", padding: "5px", borderRadius: "50px"}}>
                           <button type="button" onClick={()=>setAuthMode('login')} style={{flex: 1, padding: "12px", borderRadius: "50px", border: "none", fontWeight: "700", background: authMode === 'login' ? 'var(--gig-black)' : 'transparent', color: authMode === 'login' ? 'var(--gig-white)' : 'var(--gig-grey)', cursor: "pointer", transition: "0.3s"}}>Login</button>
                           <button type="button" onClick={()=>setAuthMode('register')} style={{flex: 1, padding: "12px", borderRadius: "50px", border: "none", fontWeight: "700", background: authMode === 'register' ? 'var(--gig-black)' : 'transparent', color: authMode === 'register' ? 'var(--gig-white)' : 'var(--gig-grey)', cursor: "pointer", transition: "0.3s"}}>Register</button>
                       </div>

                       <form onSubmit={handleClientAuth} style={{textAlign: "left"}}>
                         {authMode === 'register' && (
                             <>
                               <div style={{marginBottom: "15px"}}>
                                 <label style={{display: "block", marginBottom: "8px", fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)"}}>Corporate Entity</label>
                                 <input type="text" placeholder="Enter corporate name" value={authName} onChange={e=>setAuthName(e.target.value)} required style={{width: "100%"}}/>
                               </div>
                               <div style={{marginBottom: "15px"}}>
                                 <label style={{display: "block", marginBottom: "8px", fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)"}}>Primary Contact No.</label>
                                 <input type="tel" placeholder="09XX XXX XXXX" value={authContact} onChange={e=>setAuthContact(e.target.value)} required style={{width: "100%"}}/>
                               </div>
                             </>
                         )}
                         <div style={{marginBottom: "15px"}}>
                           <label style={{display: "block", marginBottom: "8px", fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)"}}>Official Email</label>
                           <input type="email" placeholder="name@company.com" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} required style={{width: "100%"}}/>
                         </div>
                         <div style={{marginBottom: "25px"}}>
                           <label style={{display: "block", marginBottom: "8px", fontSize: "0.85rem", fontWeight: "700", color: "var(--gig-grey)"}}>Access Key</label>
                           <div className="password-wrapper" style={{position: "relative"}}>
                               <input type={showPassword ? "text" : "password"} placeholder="Enter access key" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} required style={{width: "100%"}}/>
                               <i className={showPassword ? "fa-solid fa-eye-slash" : "fa-solid fa-eye"} onClick={() => setShowPassword(!showPassword)} style={{position: "absolute", right: "20px", top: "50%", transform: "translateY(-50%)", cursor: "pointer", color: "var(--gig-grey)"}}></i>
                           </div>
                         </div>
                         
                         {authError && (
                           <div style={{ backgroundColor: "#FDEDEC", color: "#e74c3c", padding: "12px", borderRadius: "12px", marginBottom: "20px", fontSize: "0.85rem", fontWeight: "700", border: "1px solid rgba(231, 76, 60, 0.2)", display: "flex", alignItems: "center" }}>
                               <i className="fa-solid fa-circle-exclamation" style={{marginRight: "8px"}}></i> {authError}
                           </div>
                         )}

                         <button 
                            type="submit" 
                            disabled={loading} 
                            style={{width: "100%", padding: "20px", fontSize: "1rem", backgroundColor: "var(--gig-black)", color: "var(--gig-white)", border: "none", borderRadius: "50px", fontWeight: "800", letterSpacing: "1px", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, transition: "all 0.3s ease"}}
                            onMouseEnter={(e) => { 
                                if(!loading) {
                                    e.currentTarget.style.backgroundColor = "var(--gig-yellow)";
                                    e.currentTarget.style.color = "var(--gig-black)";
                                }
                            }}
                            onMouseLeave={(e) => { 
                                if(!loading) {
                                    e.currentTarget.style.backgroundColor = "var(--gig-black)";
                                    e.currentTarget.style.color = "var(--gig-white)";
                                }
                            }}
                         >
                             {loading ? 'PROCESSING...' : (authMode === 'login' ? 'AUTHORIZE ACCESS' : 'ESTABLISH ENTITY')}
                         </button>
                       </form>
                   </div>
                </div>
            )}

            <div style={{width: "100%", opacity: clientUser ? 1 : 0.3, transition: "0.5s", filter: clientUser ? "none" : "grayscale(100%)", pointerEvents: clientUser ? "auto" : "none"}}>
              
              {/* YOUR EXACT FORM CODE - UNCHANGED */}
              <form onSubmit={handleSubmit}>
    
                <div className="form-group">
                    <label><i className="fa-regular fa-calendar" style={{marginRight: "8px", color: "var(--gig-grey)"}}></i> Dispatch Date</label>
                    <input 
                        type="date" 
                        ref={dateInputRef}
                        onClick={() => {
                            if (dateInputRef.current && dateInputRef.current.showPicker) {
                                dateInputRef.current.showPicker();
                            }
                        }}
                        className={errors.bookingDate ? 'input-error' : ''} 
                        value={bookingDate} 
                        onChange={(e) => {setBookingDate(e.target.value); setErrors({...errors, bookingDate: false})}} 
                        style={{ background: "var(--gig-white)", cursor: "pointer", borderColor: errors.bookingDate ? "#ef4444" : "" }} 
                    />
                    {errors.bookingDate && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> Dispatch date is required</span>}
                </div>

                <div className="row">
                    <div className="form-group col">
                        <label>Corporate Name (Distributor)</label>
                        <input type="text" className={errors.companyName ? 'input-error' : ''} value={companyName} onChange={(e) => {setCompanyName(e.target.value); setErrors({...errors, companyName: false})}} readOnly={!!clientUser} style={{backgroundColor: clientUser ? "var(--gig-white)" : "", color: clientUser ? "#9ca3af" : "var(--gig-black)", borderColor: errors.companyName ? "#ef4444" : ""}} />
                        {errors.companyName && !clientUser && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> Corporate name is required</span>}
                    </div>
                    <div className="form-group col">
                        <label>Contact Number</label>
                        <input type="tel" className={errors.contactNo ? 'input-error' : ''} value={contactNo} onChange={(e) => {setContactNo(e.target.value); setErrors({...errors, contactNo: false})}} readOnly={!!clientUser} style={{backgroundColor: clientUser ? "var(--gig-white)" : "", color: clientUser ? "#9ca3af" : "var(--gig-black)", borderColor: errors.contactNo ? "#ef4444" : ""}}/>
                        {errors.contactNo && !clientUser && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> Contact number is required</span>}
                    </div>
                </div>

                <div className="form-group" style={{marginTop: "20px"}}>
                    <label style={{ fontSize: "1.05rem", color: "var(--gig-black)" }}><i className="fa-solid fa-industry" style={{marginRight: "8px", color: "var(--gig-grey)"}}></i> Supplier Details</label>
                    
                    <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "15px", marginBottom: "15px", marginTop: "15px" }}>
                        <div>
                            <label>Corporate Name</label>
                            <input type="text" placeholder="Enter corporate name" className={errors.supplierCorpName ? 'input-error' : ''} value={supplierCorpName} onChange={(e) => {setSupplierCorpName(e.target.value); setErrors({...errors, supplierCorpName: false})}} style={{ background: "var(--gig-white)", borderColor: errors.supplierCorpName ? "#ef4444" : "" }} />
                            {errors.supplierCorpName && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> Supplier corporate name is required</span>}
                        </div>
                    </div>
                    
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginBottom: "15px" }}>
                        <div>
                            <label>First Name</label>
                            <input type="text" placeholder="Contact Person First Name" className={errors.supplierFirstName ? 'input-error' : ''} value={supplierFirstName} onChange={(e) => {setSupplierFirstName(e.target.value); setErrors({...errors, supplierFirstName: false})}} style={{ background: "var(--gig-white)", borderColor: errors.supplierFirstName ? "#ef4444" : "" }} />
                            {errors.supplierFirstName && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> First name is required</span>}
                        </div>
                        <div>
                            <label>Last Name</label>
                            <input type="text" placeholder="Contact Person Last Name" className={errors.supplierLastName ? 'input-error' : ''} value={supplierLastName} onChange={(e) => {setSupplierLastName(e.target.value); setErrors({...errors, supplierLastName: false})}} style={{ background: "var(--gig-white)", borderColor: errors.supplierLastName ? "#ef4444" : "" }} />
                            {errors.supplierLastName && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> Last name is required</span>}
                        </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px" }}>
                        <div>
                            <label>Contact Number</label>
                            <input type="tel" placeholder="Primary Contact Number" className={errors.supplierContact ? 'input-error' : ''} value={supplierContact} onChange={(e) => {setSupplierContact(e.target.value); setErrors({...errors, supplierContact: false})}} style={{ background: "var(--gig-white)", borderColor: errors.supplierContact ? "#ef4444" : "" }} />
                            {errors.supplierContact && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> Contact number is required</span>}
                        </div>
                        <div>
                            <label>Phone Number (Optional)</label>
                            <input type="tel" placeholder="Alternative Phone Number" value={supplierPhone} onChange={(e) => setSupplierPhone(e.target.value)} style={{ background: "var(--gig-white)" }} />
                        </div>
                    </div>
                </div>

                {/* CASCADING DROPDOWNS - ORIGIN */}
                <div className="form-group" style={{marginTop: "30px"}}>
                    <label style={{ fontSize: "1.05rem", color: "var(--gig-black)" }}><i className="fa-solid fa-arrow-up-from-bracket" style={{marginRight: "8px", color: "var(--gig-grey)"}}></i> Supplier Location (Origin)</label>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginTop: "15px" }}>
                        <div>
                            <label>Province</label>
                            <select className={errors.originProv ? 'input-error' : ''} value={originProv} onChange={(e) => { setOriginProv(e.target.value); setOriginCity(''); setErrors({...errors, originProv: false}); }} style={{ background: "var(--gig-white)", color: originProv ? "var(--gig-black)" : "#9ca3af", cursor: "pointer", padding: "16px", borderRadius: "12px", border: errors.originProv ? "1px solid #ef4444" : "1px solid rgba(0,0,0,0.05)" }}>
                                <option value="" disabled>Select Province</option>
                                {PH_PROVINCES.map((prov, index) => <option key={index} value={prov}>{prov}</option>)}
                            </select>
                            {errors.originProv && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> Province is required</span>}
                        </div>
                        <div>
                            <label>City / Municipality</label>
                            <select className={errors.originCity ? 'input-error' : ''} value={originCity} onChange={(e) => {setOriginCity(e.target.value); setErrors({...errors, originCity: false})}} disabled={!originProv} style={{ background: "var(--gig-white)", color: originCity ? "var(--gig-black)" : "var(--gig-grey)", cursor: !originProv ? "not-allowed" : "pointer", opacity: !originProv ? 0.6 : 1, padding: "16px", borderRadius: "12px", border: errors.originCity ? "1px solid #ef4444" : "1px solid rgba(0,0,0,0.05)" }}>
                                <option value="" disabled>Select City / Municipality</option>
                                {originProv && PH_LOCATIONS[originProv] && PH_LOCATIONS[originProv].map((city, index) => <option key={index} value={city}>{city}</option>)}
                            </select>
                            {errors.originCity && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> City is required</span>}
                        </div>
                        <div>
                            <label>Exact Location</label>
                            <input type="text" placeholder="Bldg, Street, Barangay" className={errors.originExact ? 'input-error' : ''} value={originExact} onChange={(e) => {setOriginExact(e.target.value); setErrors({...errors, originExact: false})}} style={{ background: "var(--gig-white)", borderColor: errors.originExact ? "#ef4444" : "" }} />
                            {errors.originExact && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> Exact location is required</span>}
                        </div>
                    </div>
                </div>

                {/* CASCADING DROPDOWNS - DESTINATION */}
                <div className="form-group" style={{marginTop: "30px"}}>
                    <label style={{ fontSize: "1.05rem", color: "var(--gig-black)" }}><i className="fa-solid fa-arrow-right-to-bracket" style={{marginRight: "8px", color: "var(--gig-grey)"}}></i> Supply Location (Destination)</label>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginTop: "15px" }}>
                        <div>
                            <label>Province</label>
                            <select className={errors.destProv ? 'input-error' : ''} value={destProv} onChange={(e) => { setDestProv(e.target.value); setDestCity(''); setErrors({...errors, destProv: false}); }} style={{ background: "var(--gig-white)", color: destProv ? "var(--gig-black)" : "#9ca3af", cursor: "pointer", padding: "16px", borderRadius: "12px", border: errors.destProv ? "1px solid #ef4444" : "1px solid rgba(0,0,0,0.05)" }}>
                                <option value="" disabled>Select Province</option>
                                {PH_PROVINCES.map((prov, index) => <option key={index} value={prov}>{prov}</option>)}
                            </select>
                            {errors.destProv && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> Province is required</span>}
                        </div>
                        <div>
                            <label>City / Municipality</label>
                            <select className={errors.destCity ? 'input-error' : ''} value={destCity} onChange={(e) => {setDestCity(e.target.value); setErrors({...errors, destCity: false})}} disabled={!destProv} style={{ background: "var(--gig-white)", color: destCity ? "var(--gig-black)" : "var(--gig-grey)", cursor: !destProv ? "not-allowed" : "pointer", opacity: !destProv ? 0.6 : 1, padding: "16px", borderRadius: "12px", border: errors.destCity ? "1px solid #ef4444" : "1px solid rgba(0,0,0,0.05)" }}>
                                <option value="" disabled>Select City / Municipality</option>
                                {destProv && PH_LOCATIONS[destProv] && PH_LOCATIONS[destProv].map((city, index) => <option key={index} value={city}>{city}</option>)}
                            </select>
                            {errors.destCity && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> City is required</span>}
                        </div>
                        <div>
                            <label>Exact Location</label>
                            <input type="text" placeholder="Bldg, Street, Barangay" className={errors.destExact ? 'input-error' : ''} value={destExact} onChange={(e) => {setDestExact(e.target.value); setErrors({...errors, destExact: false})}} style={{ background: "var(--gig-white)", borderColor: errors.destExact ? "#ef4444" : "" }} />
                            {errors.destExact && <span style={{ color: "#ef4444", fontSize: "0.8rem", marginTop: "6px", display: "block", fontWeight: "600" }}><i className="fa-solid fa-circle-exclamation"></i> Exact location is required</span>}
                        </div>
                    </div>
                </div>

                <div className="form-group" style={{marginTop: "30px"}}>
                    <label>
                        Special Directives <span style={{ color: "#9ca3af", fontWeight: "normal" }}>(Optional)</span>
                    </label>
                    <textarea rows="3" placeholder="Fragile asset, strict timeline..." value={additionalInfo} onChange={(e) => setAdditionalInfo(e.target.value)} />
                </div>

                {/* GLOBAL ERROR BANNER */}
                {errors && Object.values(errors).some(Boolean) && (
                    <div style={{ backgroundColor: "#FDEDEC", color: "#e74c3c", padding: "16px", borderRadius: "12px", marginTop: "25px", fontSize: "0.95rem", fontWeight: "700", border: "1px solid rgba(231, 76, 60, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <i className="fa-solid fa-triangle-exclamation" style={{marginRight: "10px", fontSize: "1.2rem"}}></i> 
                        Cannot confirm dispatch. Please fill in all required fields marked in red above.
                    </div>
                )}

                <button 
                    type="submit" 
                    disabled={loading || !clientUser || clientUser?.accountStatus === "pending"} 
                    style={{ width:'100%', padding: "22px", fontSize: "1.2rem", marginTop: "30px", backgroundColor: "var(--gig-black)", color: "var(--gig-white)", border: "none", borderRadius: "50px", fontWeight: "800", letterSpacing: "1px", cursor: (loading || !clientUser || clientUser?.accountStatus === "pending") ? "not-allowed" : "pointer", opacity: (loading || !clientUser || clientUser?.accountStatus === "pending") ? 0.5 : 1, transition: "all 0.3s ease" }}
                    onMouseEnter={(e) => { 
                        if(!loading && clientUser && clientUser.accountStatus !== "pending") {
                            e.currentTarget.style.backgroundColor = "var(--gig-yellow)";
                            e.currentTarget.style.color = "var(--gig-black)";
                            e.currentTarget.style.transform = "translateY(-3px)";
                        }
                    }}
                    onMouseLeave={(e) => { 
                        if(!loading && clientUser && clientUser.accountStatus !== "pending") {
                            e.currentTarget.style.backgroundColor = "var(--gig-black)";
                            e.currentTarget.style.color = "var(--gig-white)";
                            e.currentTarget.style.transform = "translateY(0)";
                        }
                    }}
                >
                    {loading ? "TRANSMITTING..." : "CONFIRM DISPATCH"} <i className="fa-solid fa-paper-plane" style={{color: "inherit", marginLeft: "8px"}}></i>
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT SIDE: RECENT SHIPMENTS SLIDE-OUT */}
          <div style={{
              flex: showRecent ? "1 1 35%" : "0 0 0%",
              opacity: showRecent ? 1 : 0,
              width: showRecent ? "auto" : "0",
              height: showRecent ? "auto" : "0",
              overflow: "hidden",
              transition: "all 0.6s cubic-bezier(0.4, 0, 0.2, 1)",
              backgroundColor: "var(--gig-card-white)",
              borderRadius: "24px",
              boxShadow: showRecent ? "0 20px 40px rgba(0,0,0,0.08)" : "none",
              display: "flex",
              flexDirection: "column",
              minWidth: showRecent ? "300px" : "0" // Prevents squishing during the slide out
          }}>
              <div style={{ padding: "35px 30px", width: "100%" }}>
                  <h3 style={{ fontSize: "1.4rem", marginBottom: "25px", borderBottom: "3px solid var(--gig-yellow)", paddingBottom: "10px", display: "inline-block" }}>
                      Recent Cargo
                  </h3>
                  
                  <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                      {recentShipments.length === 0 ? (
                          <p style={{ color: "var(--gig-grey)", fontStyle: "italic" }}>No logistics data available.</p>
                      ) : (
                          recentShipments.map(tx => (
                              <div key={tx.id} style={{ 
                                  padding: "20px", 
                                  border: "1px solid rgba(0,0,0,0.05)", 
                                  borderRadius: "16px",
                                  backgroundColor: "var(--gig-white)",
                                  transition: "transform 0.2s, box-shadow 0.2s",
                                  cursor: "pointer"
                              }}
                              onMouseEnter={(e) => {
                                  e.currentTarget.style.transform = "translateY(-3px)";
                                  e.currentTarget.style.boxShadow = "0 10px 20px rgba(0,0,0,0.05)";
                              }}
                              onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = "translateY(0)";
                                  e.currentTarget.style.boxShadow = "none";
                              }}
                              onClick={() => navigate(`/tracking?ref=${tx.referenceNo}`)}
                              >
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                                      <span style={{ fontWeight: "800", color: "var(--gig-black)" }}>#{tx.referenceNo}</span>
                                      <span className={`status-badge status-${(tx.status || 'Pending').toLowerCase()}`} style={{ fontSize: "0.7rem", padding: "4px 8px" }}>
                                          {tx.status || 'Pending'}
                                      </span>
                                  </div>
                                  <div style={{ fontSize: "0.85rem", color: "var(--gig-grey)", lineHeight: "1.6" }}>
                                      <div><i className="fa-solid fa-clock" style={{width: "20px", color: "var(--gig-yellow)"}}></i> {tx.bookingDate}</div>
                                      <div style={{ marginTop: "4px" }}><i className="fa-solid fa-location-dot" style={{width: "20px", color: "var(--gig-yellow)"}}></i> {tx.unloadedArea || tx.destCity}</div>
                                  </div>
                              </div>
                          ))
                      )}
                  </div>
                  
                  {recentShipments.length > 0 && (
                      <button 
                          onClick={() => {
                              setShowRecent(false); // Close the side panel
                              setTimeout(() => setShowHistoryModal(true), 300); // Open full history modal after a slight delay
                          }}
                          style={{ 
                              marginTop: "25px", 
                              width: "100%",
                              background: "none", 
                              border: "none", 
                              color: "var(--gig-black)", 
                              fontWeight: "800", 
                              cursor: "pointer",
                              padding: "10px",
                              transition: "color 0.3s"
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.color = "var(--gig-grey)"}
                          onMouseLeave={(e) => e.currentTarget.style.color = "var(--gig-black)"}
                      >
                          VIEW FULL HISTORY <i className="fa-solid fa-arrow-right" style={{marginLeft: "5px"}}></i>
                      </button>
                  )}
              </div>
          </div>

        </div>
      </section>

      <button 
         className="floating-feedback-btn" 
         onClick={() => setShowFeedbackModal(true)}
         style={{ backgroundColor: "var(--gig-black)", color: "var(--gig-white)", border: "none", transition: "all 0.3s ease", cursor: "pointer" }}
         onMouseEnter={(e) => { 
             e.currentTarget.style.backgroundColor = "var(--gig-yellow)";
             e.currentTarget.style.color = "var(--gig-black)";
         }}
         onMouseLeave={(e) => { 
             e.currentTarget.style.backgroundColor = "var(--gig-black)";
             e.currentTarget.style.color = "var(--gig-white)";
         }}
      >
         <i className="fa-solid fa-comment-dots" style={{color: "inherit", marginRight: "8px"}}></i> Feedback
      </button>

      {showHistoryModal && (() => {
        const indexOfLastItem = currentPage * itemsPerPage;
        const indexOfFirstItem = indexOfLastItem - itemsPerPage;
        const currentItems = clientTransactions.slice(indexOfFirstItem, indexOfLastItem);
        const totalPages = Math.ceil(clientTransactions.length / itemsPerPage);

        return (
          <div className="modal-overlay" onClick={() => setShowHistoryModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "1200px", padding: "40px", width: "95%" }}>
              <button className="close-btn" onClick={() => setShowHistoryModal(false)} style={{ position: "absolute", top: "25px", right: "25px" }}><i className="fa-solid fa-xmark"></i></button>
              <h2 style={{ marginBottom: "30px", fontSize: "2rem", letterSpacing: "-1px", textAlign: "left" }}><i className="fa-solid fa-box-archive" style={{color: "var(--gig-yellow)"}}></i> Complete Shipment History</h2>
              <div className="admin-table-wrapper" style={{ maxHeight: "60vh", overflowY: "auto", overflowX: "auto" }}>
                <table className="styled-table" style={{ textAlign: "left", width: "100%", minWidth: "900px" }}>
  <thead style={{ position: "sticky", top: 0, zIndex: 1, backgroundColor: "rgba(248, 247, 247, 0.95)" }}>
    <tr>
        <th>Ref ID</th>
        <th>Date</th>
        <th>Supplier</th>
        <th>Route</th>
        <th>Status</th>
        <th>Action</th>
    </tr>
  </thead>
  <tbody>
    {clientTransactions.length === 0 ? (
      <tr><td colSpan="6" style={{ textAlign: "center", padding: "30px", color: "var(--gig-grey)" }}>No shipments found.</td></tr>
    ) : (
      currentItems.map(tx => (
        <tr key={tx.id}>
          <td style={{fontWeight: "800", letterSpacing: "1px", color: "var(--gig-black)"}}>{tx.referenceNo}</td>
          <td>{tx.bookingDate}</td>
          <td style={{color: "var(--gig-grey)", fontWeight: "600"}}>{tx.supplierCorpName || 'N/A'}</td>
          
          <td style={{fontSize: "0.85rem", color: "var(--gig-grey)", fontWeight: "600", lineHeight: "1.5"}}>{tx.loadedArea} <br/> <i className="fa-solid fa-arrow-down" style={{margin: "5px 0", color: "var(--gig-yellow)"}}></i> <br/> {tx.unloadedArea}</td>
          <td><span className={`status-badge status-${(tx.status || 'Pending').toLowerCase()}`}>{tx.status || 'Pending'}</span></td>
          <td><button className="btn-outline" onClick={() => { setShowHistoryModal(false); navigate(`/tracking?ref=${tx.referenceNo}`); }} style={{padding: "8px 15px", fontSize: "0.8rem"}}>Track</button></td>
        </tr>
      ))
    )}
  </tbody>
</table>
              </div>

              {totalPages > 1 && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "25px", paddingTop: "20px", borderTop: "1px solid var(--gig-light-grey)" }}>
                  <button className="btn-outline" disabled={currentPage === 1} onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} style={{ padding: "10px 20px", opacity: currentPage === 1 ? 0.4 : 1, cursor: currentPage === 1 ? "not-allowed" : "pointer" }}><i className="fa-solid fa-chevron-left" style={{marginRight: "8px"}}></i> Previous</button>
                  <span style={{ fontWeight: "700", color: "var(--gig-grey)", fontSize: "0.95rem" }}>Page {currentPage} of {totalPages}</span>
                  <button className="btn-outline" disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} style={{ padding: "10px 20px", opacity: currentPage === totalPages ? 0.4 : 1, cursor: currentPage === totalPages ? "not-allowed" : "pointer" }}>Next <i className="fa-solid fa-chevron-right" style={{marginLeft: "8px"}}></i></button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {showLogoutModal && (
        <div className="modal-overlay" onClick={() => setShowLogoutModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "400px", padding: "40px", textAlign: "center", borderRadius: "20px" }}>
            <i className="fa-solid fa-arrow-right-from-bracket" style={{ fontSize: "3rem", color: "#ef4444", marginBottom: "20px" }}></i>
            <h2 style={{ marginBottom: "15px", fontSize: "1.8rem", letterSpacing: "-0.5px" }}>Confirm Logout</h2>
            <p style={{ color: "var(--gig-grey)", marginBottom: "30px", lineHeight: "1.6" }}>Are you sure you want to securely log out of your account?</p>
            <div style={{ display: "flex", gap: "15px", justifyContent: "center" }}>
              <button className="btn-outline" onClick={() => setShowLogoutModal(false)} style={{ padding: "15px 20px", flex: 1, borderRadius: "12px" }}>Cancel</button>
              <button className="btn-primary" onClick={() => { setShowLogoutModal(false); handleClientLogout(); }} style={{ padding: "15px 20px", flex: 1, backgroundColor: "#ef4444", border: "none", color: "white", borderRadius: "12px" }}>Log Out</button>
            </div>
          </div>
        </div>
      )}
      
      <footer>
        <h2 style={{margin: "0 0 20px 0", color: "var(--gig-white)", fontSize: "2rem", fontWeight: "900", letterSpacing: "-1px"}}>GIG<span style={{color: "var(--gig-yellow)"}}>.</span></h2>
        <p style={{marginBottom: "30px", color: "rgba(255,255,255,0.7)", fontWeight: "500", fontSize: "1rem"}}><i className="fa-solid fa-phone" style={{color: "var(--gig-yellow)", marginRight: "10px"}}></i> +63 912 345 6789 <span style={{margin: "0 25px", color: "rgba(255,255,255,0.2)"}}>|</span> <i className="fa-solid fa-envelope" style={{color: "var(--gig-yellow)", marginRight: "10px"}}></i> dispatch@giglogistics.com</p>
        <p style={{fontSize: "0.85rem", color: "rgba(255,255,255,0.4)", fontWeight: "500"}}>&copy; 2026 GIG Logistics Service. All Rights Reserved.</p>
      </footer>
    </>
  );
}

export default Home;