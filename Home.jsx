import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { collection, query, getDocs, doc, updateDoc, addDoc, arrayUnion, serverTimestamp, onSnapshot, where } from "firebase/firestore";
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

function Staff() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState("All");
  const [viewMode, setViewMode] = useState("grid"); 
  const [loading, setLoading] = useState(true); 
  
  const [globalSearch, setGlobalSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("All Time"); 

  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({ driver: "", update: "", arrival: "" });
  const [cancelModal, setCancelModal] = useState(null);
  const [reason, setReason] = useState("");
  
  const [showManualModal, setShowManualModal] = useState(false);
  const [podImageModal, setPodImageModal] = useState(null); 
  
  // Manual Form States
  const [manualForm, setManualForm] = useState({ companyName: "", contactNumber: "", bookingDate: "", additionalInfo: "" });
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

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  const currentUser = sessionStorage.getItem("currentUser");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const toastTimeoutRef = useRef(null);

  const showToast = (message, type = "success") => {
      setToast({ show: true, message, type });
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3500);
  };

  const handleCopyRef = (textToCopy) => {
      navigator.clipboard.writeText(textToCopy);
      showToast(`Copied ID: ${textToCopy}`);
  };

  useEffect(() => {
    let unsubscribeNotifs;

    if (!currentUser) {
        navigate("/login");
    } else {
      loadBookings(); 
      unsubscribeNotifs = setupNotifications(); 
    }
    
    return () => { 
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current); 
        if (unsubscribeNotifs) unsubscribeNotifs(); 
    };
  }, [navigate, currentUser]); 

  useEffect(() => { setCurrentPage(1); }, [activeTab, viewMode, globalSearch, dateFilter]);

  const setupNotifications = () => {
    const q = query(collection(db, "bookings"));
    return onSnapshot(q, (snapshot) => {
        const notifs = [];
        const now = new Date();
        
        snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const docTime = data.timestamp ? new Date(data.timestamp.seconds * 1000) : new Date();
            const formattedDate = docTime.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute:'2-digit' });
            
            if (data.status === "Pending") {
                notifs.push({
                    id: docSnap.id + "-pending",
                    message: `New client booking received: ${data.companyName}`,
                    time: formattedDate,
                    timestamp: docTime.getTime(),
                    urgent: false
                });
            }

            if (data.deliveryDateTime && data.status !== "Unloaded" && data.status !== "Cancelled") {
                const deliveryDate = new Date(data.deliveryDateTime);
                const timeDiff = deliveryDate.getTime() - now.getTime();
                const hoursLeft = timeDiff / (1000 * 3600);
                
                if (hoursLeft > 0 && hoursLeft <= 24) {
                    notifs.push({
                        id: docSnap.id + "-urgent",
                        message: `URGENT: ${data.referenceNo} is due for delivery in less than 24 hours!`,
                        time: `${formattedDate} (${Math.ceil(hoursLeft)} hrs left)`,
                        timestamp: docTime.getTime(),
                        urgent: true
                    });
                }
            }
        });
        
        notifs.sort((a, b) => b.timestamp - a.timestamp);
        setNotifications(notifs);
    });
  };

  const loadBookings = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "bookings"));
      const snapshot = await getDocs(q);
      const loadedBookings = [];

      snapshot.forEach((docSnap) => {
        loadedBookings.push({ id: docSnap.id, ...docSnap.data() });
      });

      loadedBookings.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
      setBookings(loadedBookings);
    } catch (err) { console.error(err); } 
    finally { setLoading(false); }
  };

  const generateRef = async () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let isUnique = false;
    let newRef = "";

    showToast("Generating secure ID...", "success");

    while (!isUnique) {
        newRef = `GIG-${Array.from({length:4}, ()=>chars.charAt(Math.floor(Math.random()*chars.length))).join('')}-${Array.from({length:3}, ()=>chars.charAt(Math.floor(Math.random()*chars.length))).join('')}`;
        
        const q = query(collection(db, "bookings"), where("referenceNo", "==", newRef));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
            isUnique = true;
        }
    }
    
    setRefNo(newRef);
  };

  const handleUpdateStatus = async (docId, newStatus) => {
    try {
      const updateData = { status: newStatus };
      if (newStatus === "Approved") updateData.assignedTo = currentUser;
      
      updateData.trackingLogs = arrayUnion({ 
          date: new Date().toISOString(), 
          detail: `Status changed to ${newStatus}` 
      });

      await updateDoc(doc(db, "bookings", docId), updateData);
      showToast(`Shipment ${newStatus} successfully.`);
      loadBookings();
    } catch (err) { showToast("Error updating status.", "error"); }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    try {
      await updateDoc(doc(db, "bookings", cancelModal.id), { 
          status: "Cancelled", 
          cancelReason: reason.trim(), 
          trackingLogs: arrayUnion({ date: new Date().toISOString(), detail: `CANCELLED: ${reason.trim()}` }) 
      });
      setCancelModal(null); setReason(""); 
      showToast("Shipment Cancelled.", "success");
      loadBookings();
    } catch (err) { showToast("Error cancelling shipment.", "error"); }
  };

  const handleTimelineUpdate = async (e) => {
    e.preventDefault();
    try {
      const updateData = { driverName: editForm.driver, deliveryDateTime: editForm.arrival };
      if (editForm.update.trim() !== "") {
        updateData.trackingLogs = arrayUnion({ date: new Date().toISOString(), detail: editForm.update.trim() });
        updateData.currentLocation = editForm.update.trim();
      }
      await updateDoc(doc(db, "bookings", editModal.id), updateData);
      setEditModal(null); 
      showToast("Timeline Successfully Updated.");
      loadBookings();
    } catch (err) { showToast("Error updating timeline.", "error"); }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault(); 
    if (!refNo) return showToast("Please generate a System Identifier first.", "error");
    if (!originProv || !originCity || !originExact) return showToast("Please complete the Origin location.", "error");
    if (!destProv || !destCity || !destExact) return showToast("Please complete the Destination location.", "error");
    
    setLoading(true);
    
    const combinedLoadArea = `${originExact}, ${originCity}, ${originProv}`;
    const combinedUnloadArea = `${destExact}, ${destCity}, ${destProv}`;

    try {
      await addDoc(collection(db, "bookings"), {
        referenceNo: refNo, 
        companyName: manualForm.companyName, 
        contactNumber: manualForm.contactNumber, 
        supplierCorpName,
        supplierFirstName,
        supplierLastName,
        supplierContact,
        supplierPhone,
        loadedArea: combinedLoadArea, 
        unloadedArea: combinedUnloadArea,
        bookingDate: manualForm.bookingDate, 
        additionalInfo: manualForm.additionalInfo ? `${manualForm.additionalInfo} (Manual)` : "(Manual)", 
        clientEmail: "dispatch_internal@gig.com",
        status: "Approved", 
        assignedTo: currentUser, 
        timestamp: serverTimestamp(), 
        trackingLogs: [{ date: new Date().toISOString(), detail: "Manual booking processed by dispatch." }]
      });
      
      setShowManualModal(false); 
      setManualForm({ companyName: "", contactNumber: "", bookingDate: "", additionalInfo: "" });
      setSupplierCorpName(""); setSupplierFirstName(""); setSupplierLastName(""); setSupplierContact(""); setSupplierPhone("");
      setOriginProv(""); setOriginCity(""); setOriginExact("");
      setDestProv(""); setDestCity(""); setDestExact(""); setRefNo("");
      
      showToast(`Manual Booking Created: ${refNo}`);
      loadBookings();
    } catch (err) { setLoading(false); showToast("Error creating manual booking.", "error"); }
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

  const checkDateMatch = (b) => {
      if (dateFilter === "All Time") return true;
      
      const now = new Date();
      const bDate = b.bookingDate ? new Date(b.bookingDate) : (b.timestamp ? new Date(b.timestamp.seconds * 1000) : null);
      
      if (!bDate) return false;

      if (dateFilter === "Today") {
          return bDate.toDateString() === now.toDateString();
      } else if (dateFilter === "Last 7 Days") {
          const diffTime = Math.abs(now - bDate);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          return diffDays <= 7;
      } else if (dateFilter === "This Month") {
          return bDate.getMonth() === now.getMonth() && bDate.getFullYear() === now.getFullYear();
      }
      return true;
  };

  const getTabCount = (tab) => {
      return bookings.filter(b => {
          if (!checkDateMatch(b)) return false;

          if (tab === "All") return true;
          if (tab === "Me") return b.assignedTo === currentUser;
          if (tab === "Rejected") return (b.status === "Rejected" || b.status === "Cancelled");
          return b.status === tab;
      }).length;
  };

  const filteredBookings = bookings.filter(b => {
      if (!checkDateMatch(b)) return false;

      let tabMatch = false;
      if (activeTab === "All") tabMatch = true;
      else if (activeTab === "Me") tabMatch = b.assignedTo === currentUser;
      else if (activeTab === "Rejected") tabMatch = (b.status === "Rejected" || b.status === "Cancelled");
      else tabMatch = b.status === activeTab;

      if (!tabMatch) return false;

      const searchLower = globalSearch.toLowerCase();
      return (
          (b.referenceNo || "").toLowerCase().includes(searchLower) ||
          (b.companyName || "").toLowerCase().includes(searchLower) ||
          (b.supplierCorpName || "").toLowerCase().includes(searchLower) || 
          (b.driverName || "").toLowerCase().includes(searchLower) ||
          (b.contactNumber || "").toLowerCase().includes(searchLower) ||
          (b.supplierContact || "").toLowerCase().includes(searchLower) ||
          (b.distributorEmail || b.clientEmail || "").toLowerCase().includes(searchLower)
      );
  });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentBookings = filteredBookings.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredBookings.length / itemsPerPage) || 1;

  const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(prev => prev + 1); };
  const handlePrevPage = () => { if (currentPage > 1) setCurrentPage(prev => prev - 1); };

  const renderActionButtons = (b) => (
    <div style={{display:'flex', gap:'8px', marginTop: "15px"}}>
        {b.status === "Pending" && <button className="action-btn btn-accept" onClick={() => handleUpdateStatus(b.id, "Approved")}>APPROVE</button>}
        {b.status === "Approved" && <button className="action-btn btn-load" onClick={() => handleUpdateStatus(b.id, "Loaded")}>LOAD</button>}
        {b.status === "Loaded" && <button className="action-btn btn-accept" onClick={() => handleUpdateStatus(b.id, "Unloaded")}>UNLOAD</button>}
        
        {(b.status === "Approved" || b.status === "Loaded") && (
            <>
                <button className="action-btn" style={{background: "var(--gig-white)", color: "var(--gig-black)", border: "2px solid var(--gig-light-grey)", flex: 0.3}} onClick={() => {setEditModal(b); setEditForm({driver:b.driverName||"", update:"", arrival:b.deliveryDateTime||""})}}><i className="fa-solid fa-pen"></i></button>
                <button className="action-btn btn-reject-outline" style={{flex: 0.3}} onClick={() => setCancelModal(b)}><i className="fa-solid fa-xmark"></i></button>
            </>
        )}

        {b.status === "Unloaded" && b.podImage && (
            <button className="action-btn" style={{background: "var(--gig-white)", color: "var(--gig-black)", border: "2px solid var(--gig-yellow)", flex: 1}} onClick={() => setPodImageModal(b.podImage)}>
                <i className="fa-solid fa-image" style={{marginRight: "5px"}}></i> VIEW POD
            </button>
        )}
    </div>
  );

  const getShortStatus = (status) => {
      if(status === "Approved") return "APPRVD";
      if(status === "Unloaded") return "DONE";
      if(status === "Cancelled") return "CANCELD";
      if(status === "Rejected") return "REJECT";
      return status ? status.toUpperCase() : "PENDING";
  };

  return (
    <>
      <div className={`toast-notification ${toast.type === "error" ? "toast-error" : "toast-success"}`} style={{ right: toast.show ? "20px" : "-400px" }}>
        <span><i className={`fa-solid ${toast.type === "error" ? "fa-circle-exclamation" : "fa-circle-check"}`}></i> {toast.message}</span>
        <i className="fa-solid fa-xmark toast-close" onClick={() => setToast({show: false})}></i>
      </div>

      {showManualModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{textAlign: "left", maxWidth: "800px", maxHeight: "90vh", overflowY: "auto"}}>
            <h3 style={{ margin: "0 0 5px 0", fontSize: "1.8rem", fontWeight: "900", letterSpacing: "-1px" }}><i className="fa-solid fa-address-book" style={{ color: "var(--gig-yellow)" }}></i> Manual Register</h3>
            <p style={{marginBottom: "30px", color: "var(--gig-grey)", fontSize: "0.95rem", fontWeight: "600"}}>Bypasses client portal and auto-approves shipment.</p>
            
            <form onSubmit={handleManualSubmit}>
              <div className="row">
                  <div className="form-group col">
                    <label>Corporate Client (Destination)</label>
                    <input type="text" placeholder="Entity Name" required value={manualForm.companyName} onChange={e => setManualForm({...manualForm, companyName: e.target.value})} style={{ background: "var(--gig-white)" }}/>
                  </div>
                  <div className="form-group col">
                    <label>Client Comms Line</label>
                    <input type="tel" placeholder="09XX XXX XXXX" required value={manualForm.contactNumber} onChange={e => setManualForm({...manualForm, contactNumber: e.target.value})} style={{ background: "var(--gig-white)" }}/>
                  </div>
              </div>

              {/* ADDED SUPPLIER DETAILS TO MATCH HOME.JSX */}
              <div className="form-group" style={{marginTop: "20px"}}>
                  <label><i className="fa-solid fa-industry" style={{marginRight: "8px", color: "var(--gig-grey)"}}></i> Supplier Details (Origin)</label>
                  
                  <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "15px", marginBottom: "15px" }}>
                      <input type="text" placeholder="Corporate Name" required value={supplierCorpName} onChange={(e) => setSupplierCorpName(e.target.value)} style={{ background: "var(--gig-white)" }} />
                  </div>
                  
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginBottom: "15px" }}>
                      <input type="text" placeholder="Contact Person First Name" required value={supplierFirstName} onChange={(e) => setSupplierFirstName(e.target.value)} style={{ background: "var(--gig-white)" }} />
                      <input type="text" placeholder="Contact Person Last Name" required value={supplierLastName} onChange={(e) => setSupplierLastName(e.target.value)} style={{ background: "var(--gig-white)" }} />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px" }}>
                      <input type="tel" placeholder="Contact Number" required value={supplierContact} onChange={(e) => setSupplierContact(e.target.value)} style={{ background: "var(--gig-white)" }} />
                      <input type="tel" placeholder="Phone Number (Optional)" value={supplierPhone} onChange={(e) => setSupplierPhone(e.target.value)} style={{ background: "var(--gig-white)" }} />
                  </div>
              </div>

              <div className="form-group" style={{marginTop: "30px"}}>
                <label><i className="fa-solid fa-arrow-up-from-bracket" style={{marginRight: "8px", color: "var(--gig-grey)"}}></i> Extraction Origin</label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px" }}>
                   <select 
                       required 
                       value={originProv} 
                       onChange={(e) => { setOriginProv(e.target.value); setOriginCity(''); }} 
                       style={{ background: "var(--gig-white)", color: originProv ? "var(--gig-black)" : "#9ca3af", cursor: "pointer", padding: "16px", borderRadius: "12px", border: "1px solid rgba(0,0,0,0.05)" }}
                   >
                       <option value="" disabled>Select Province</option>
                       {PH_PROVINCES.map((prov, index) => <option key={index} value={prov}>{prov}</option>)}
                   </select>
                   <select 
                       required 
                       value={originCity} 
                       onChange={(e) => setOriginCity(e.target.value)} 
                       disabled={!originProv} 
                       style={{ background: "var(--gig-white)", color: originCity ? "var(--gig-black)" : "var(--gig-grey)", cursor: !originProv ? "not-allowed" : "pointer", opacity: !originProv ? 0.6 : 1, padding: "16px", borderRadius: "12px", border: "1px solid rgba(0,0,0,0.05)" }}
                   >
                       <option value="" disabled>Select City / Municipality</option>
                       {originProv && PH_LOCATIONS[originProv] && PH_LOCATIONS[originProv].map((city, index) => <option key={index} value={city}>{city}</option>)}
                   </select>
                   <input type="text" required placeholder="Exact Location (Bldg, St)" value={originExact} onChange={e => setOriginExact(e.target.value)} style={{ background: "var(--gig-white)" }} />
                </div>
              </div>

              <div className="form-group" style={{marginTop: "30px"}}>
                <label><i className="fa-solid fa-arrow-right-to-bracket" style={{marginRight: "8px", color: "var(--gig-grey)"}}></i> Drop-off Destination</label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px" }}>
                   <select 
                       required 
                       value={destProv} 
                       onChange={(e) => { setDestProv(e.target.value); setDestCity(''); }} 
                       style={{ background: "var(--gig-white)", color: destProv ? "var(--gig-black)" : "#9ca3af", cursor: "pointer", padding: "16px", borderRadius: "12px", border: "1px solid rgba(0,0,0,0.05)" }}
                   >
                       <option value="" disabled>Select Province</option>
                       {PH_PROVINCES.map((prov, index) => <option key={index} value={prov}>{prov}</option>)}
                   </select>
                   <select 
                       required 
                       value={destCity} 
                       onChange={(e) => setDestCity(e.target.value)} 
                       disabled={!destProv} 
                       style={{ background: "var(--gig-white)", color: destCity ? "var(--gig-black)" : "var(--gig-grey)", cursor: !destProv ? "not-allowed" : "pointer", opacity: !destProv ? 0.6 : 1, padding: "16px", borderRadius: "12px", border: "1px solid rgba(0,0,0,0.05)" }}
                   >
                       <option value="" disabled>Select City / Municipality</option>
                       {destProv && PH_LOCATIONS[destProv] && PH_LOCATIONS[destProv].map((city, index) => <option key={index} value={city}>{city}</option>)}
                   </select>
                   <input type="text" required placeholder="Exact Location (Bldg, St)" value={destExact} onChange={e => setDestExact(e.target.value)} style={{ background: "var(--gig-white)" }} />
                </div>
              </div>

              <div className="row" style={{marginTop: "30px"}}>
                  <div className="form-group col">
                    <label>Dispatch Date</label>
                    <input type="date" required value={manualForm.bookingDate} onChange={e => setManualForm({...manualForm, bookingDate: e.target.value})} style={{ background: "var(--gig-white)", cursor: "pointer" }} />
                  </div>
                  <div className="form-group col">
                    <label>System Identifier</label>
                    <div style={{display: "flex", gap: "10px"}}>
                        <input type="text" readOnly placeholder="Await Generation..." value={refNo} style={{border: "none", backgroundColor: "var(--gig-light-grey)", fontWeight: "800", letterSpacing: "1px"}}/>
                        <button type="button" onClick={generateRef} className="btn-primary" style={{width: "auto", borderRadius: "16px", padding: "0 20px", fontSize: "0.8rem"}}><i className="fa-solid fa-microchip"></i></button>
                    </div>
                  </div>
              </div>

              <div className="form-group" style={{marginTop: "10px"}}>
                <label>Special Directives (Internal)</label>
                <textarea rows="2" placeholder="Fragile asset, VIP client..." value={manualForm.additionalInfo} onChange={e => setManualForm({...manualForm, additionalInfo: e.target.value})} style={{ background: "var(--gig-white)" }}></textarea>
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "30px" }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, padding: "18px" }}>AUTHORIZE CREATION</button>
                <button type="button" className="btn-outline" style={{ flex: 1, padding: "18px" }} onClick={() => setShowManualModal(false)}>CANCEL</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editModal && (
        <div className="modal-overlay">
          <form className="modal-content" onSubmit={handleTimelineUpdate} style={{textAlign: "left"}}>
            <h3 style={{ margin: "0 0 15px 0", fontSize: "1.5rem", fontWeight: "900" }}><i className="fa-solid fa-pen-to-square" style={{ color: "var(--gig-yellow)" }}></i> Update Timeline</h3>
            <input type="text" placeholder="Assign Driver Name" value={editForm.driver} onChange={e => setEditForm({...editForm, driver:e.target.value})} style={{marginBottom: "15px"}}/>
            <textarea rows="2" placeholder="Location/Event Update (e.g. Cleared port authority...)" value={editForm.update} onChange={e => setEditForm({...editForm, update:e.target.value})} style={{marginBottom: "15px"}}></textarea>
            <label style={{fontSize: "0.85rem", color: "var(--gig-grey)", fontWeight: "700", marginLeft: "5px"}}>Estimated Arrival Date</label>
            <input type="date" value={editForm.arrival} onChange={e => setEditForm({...editForm, arrival:e.target.value})} style={{marginBottom: "20px"}}/>
            <div style={{display:'flex', gap:'10px'}}>
                <button type="submit" className="btn-primary" style={{flex:1}}>PUBLISH</button>
                <button type="button" className="btn-outline" style={{flex:1}} onClick={() => setEditModal(null)}>BACK</button>
            </div>
          </form>
        </div>
      )}

      {cancelModal && (
        <div className="modal-overlay">
          <form className="modal-content" style={{borderTop: "8px solid var(--danger-red)", textAlign: "left"}} onSubmit={handleConfirmCancel}>
            <h3 style={{color: "var(--danger-red)", margin: "0 0 5px 0", fontSize: "1.5rem", fontWeight: "900"}}><i className="fa-solid fa-triangle-exclamation"></i> Cancel Shipment</h3>
            <p style={{marginBottom: "20px", fontWeight: "700"}}>Ref: {cancelModal.referenceNo}</p>
            <textarea rows="3" required value={reason} onChange={e => setReason(e.target.value)} placeholder="State Official Reason..."></textarea>
            <div style={{display:'flex', gap:'10px', marginTop:'20px'}}>
                <button type="submit" className="btn-primary" style={{flex:1, backgroundColor: "var(--danger-red)", color: "white"}}>CONFIRM</button>
                <button type="button" className="btn-outline" style={{flex:1}} onClick={() => setCancelModal(null)}>BACK</button>
            </div>
          </form>
        </div>
      )}

      {podImageModal && (
        <div className="modal-overlay" onClick={() => setPodImageModal(null)}>
          <div className="modal-content" style={{textAlign: "center", padding: "20px", maxWidth: "500px", border: "1px solid var(--gig-light-grey)"}} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 15px 0", fontSize: "1.5rem", fontWeight: "900" }}><i className="fa-solid fa-camera" style={{ color: "var(--gig-yellow)", marginRight: "8px" }}></i>Proof of Delivery</h3>
            <img src={podImageModal} alt="POD" style={{width: "100%", borderRadius: "8px", marginBottom: "20px", objectFit: "cover"}} />
            <button className="btn-outline" style={{width: "100%"}} onClick={() => setPodImageModal(null)}>CLOSE</button>
          </div>
        </div>
      )}

      <header>
        <div style={{display: "flex", alignItems: "center", gap: "40px"}}>
           <div className="logo"><Link to="/"><h2>GIG<span style={{color: "var(--gig-yellow)"}}>.</span>LOGISTICS</h2></Link></div>
        </div>
        
        <form className="track-trace" onSubmit={handleGlobalSubmit} style={{maxWidth: "500px"}}>
          <i className="fa-solid fa-magnifying-glass"></i>
          <input 
            type="text" 
            placeholder="Search by ID, Name, Phone, or Email..." 
            value={globalSearch} 
            onChange={(e) => setGlobalSearch(e.target.value)} 
          />
          <button type="submit" title="Track Reference ID">TRACK</button>
        </form>

        <div className="header-actions">
           <div style={{position: "relative"}}>
               <button className="menu-btn" onClick={() => setShowNotifications(!showNotifications)} style={{position: "relative", background: "none", border: "none"}}>
                   <i className="fa-solid fa-bell"></i>
                   {notifications.length > 0 && <span className="notif-badge">{notifications.length}</span>}
               </button>
               
               {showNotifications && (
                   <div className="notif-dropdown">
                       <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px", borderBottom: "1px solid var(--gig-light-grey)", paddingBottom: "15px"}}>
                           <h4 style={{margin: 0, fontSize: "1.1rem", fontWeight: "800"}}>Live Alerts</h4>
                           {notifications.length > 0 && (
                               <button onClick={() => {setNotifications([]); setShowNotifications(false);}} style={{background: "none", border: "none", color: "var(--gig-grey)", fontWeight: "700", cursor: "pointer", fontSize: "0.85rem", transition: "0.2s"}}>Clear All</button>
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

           <div style={{position: "relative", marginLeft: "10px"}}>
               <button onClick={() => setShowProfileDropdown(!showProfileDropdown)} style={{background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center"}}>
                   <i className="fa-solid fa-circle-user" style={{color: "var(--gig-yellow)", fontSize: "1.6rem", marginRight: "8px"}}></i>
                   <span style={{color: "var(--gig-black)", fontWeight: "800", fontSize: "1rem"}}>{currentUser}</span>
                   <i className="fa-solid fa-chevron-down" style={{color: "var(--gig-grey)", fontSize: "0.75rem", marginLeft: "8px"}}></i>
               </button>

               {showProfileDropdown && (
                   <div className="profile-dropdown">
                       <div style={{borderBottom: "1px solid var(--gig-light-grey)", paddingBottom: "15px", marginBottom: "15px"}}>
                           <h4 style={{margin: "0 0 5px 0", fontSize: "1.1rem", fontWeight: "900", color: "var(--gig-black)"}}>{currentUser}</h4>
                           <p style={{margin: 0, fontSize: "0.85rem", color: "var(--gig-grey)", fontWeight: "600"}}>GIG Dispatch Team</p>
                       </div>
                       <button onClick={() => {sessionStorage.clear(); navigate('/login');}} style={{width: "100%", padding: "10px", borderRadius: "8px", backgroundColor: "#FDEDEC", color: "var(--danger-red)", border: "1px solid rgba(231, 76, 60, 0.2)", fontWeight: "800", cursor: "pointer", transition: "0.2s"}}>
                           <i className="fa-solid fa-arrow-right-from-bracket"></i> LOG OUT
                       </button>
                   </div>
               )}
           </div>

        </div>
      </header>

      <main className="dashboard-layout">
        
        <div style={{ marginBottom: "40px", display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "20px" }}>
          
          <div>
            {currentUser === "Admin" && (
                <div style={{ marginBottom: "20px" }}>
                    <button className="btn-back" onClick={() => navigate('/admin')} style={{ cursor: "pointer", padding: "10px 20px", fontSize: "0.8rem", marginBottom: "15px" }}>
                        <i className="fa-solid fa-arrow-left"></i> Return to Admin
                    </button>
                </div>
            )}
            <h1 style={{ margin: "0 0 5px 0", fontSize: "2.5rem", fontWeight: "900", letterSpacing: "-1px" }}>Operations Board</h1>
            <p style={{ margin: 0, color: "var(--gig-grey)", fontWeight: "600", fontSize: "1.1rem" }}>Manage routing and dispatch.</p>
          </div>
          
          <div style={{display: "flex", gap: "15px", alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end"}}>
              
              <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
                  <select 
                      value={dateFilter} 
                      onChange={(e) => setDateFilter(e.target.value)}
                      style={{ padding: "10px 30px 10px 35px", borderRadius: "50px", border: "2px solid var(--gig-light-grey)", outline: "none", fontWeight: "800", color: "var(--gig-black)", backgroundColor: "var(--gig-white)", cursor: "pointer", fontSize: "0.85rem", appearance: "none", WebkitAppearance: "none", height: "42px" }}
                  >
                      <option value="All Time">All Time</option>
                      <option value="Today">Today</option>
                      <option value="Last 7 Days">Last 7 Days</option>
                      <option value="This Month">This Month</option>
                  </select>
                  <i className="fa-solid fa-filter" style={{ position: "absolute", left: "14px", color: "var(--gig-grey)", fontSize: "0.85rem", pointerEvents: "none" }}></i>
                  <i className="fa-solid fa-chevron-down" style={{ position: "absolute", right: "14px", color: "var(--gig-grey)", fontSize: "0.75rem", pointerEvents: "none" }}></i>
              </div>

              <button className="btn-primary" onClick={() => setShowManualModal(true)} style={{padding: "0 24px", fontSize: "0.85rem", height: "42px"}}>
                <i className="fa-solid fa-plus" style={{marginRight: "6px"}}></i> MANUAL REGISTER
              </button>

              <div style={{display: "flex", backgroundColor: "var(--gig-white)", border: "2px solid var(--gig-light-grey)", borderRadius: "50px", overflow: "hidden", height: "42px"}}>
                 <button onClick={()=>setViewMode('grid')} style={{padding: "0 18px", border: "none", cursor: "pointer", fontWeight: "800", backgroundColor: viewMode === 'grid' ? "var(--gig-black)" : "transparent", color: viewMode === 'grid' ? "var(--gig-yellow)" : "var(--gig-grey)"}}><i className="fa-solid fa-border-all"></i></button>
                 <button onClick={()=>setViewMode('table')} style={{padding: "0 18px", border: "none", cursor: "pointer", fontWeight: "800", backgroundColor: viewMode === 'table' ? "var(--gig-black)" : "transparent", color: viewMode === 'table' ? "var(--gig-yellow)" : "var(--gig-grey)"}}><i className="fa-solid fa-list"></i></button>
              </div>

          </div>
        </div>

        <div className="tabs-container">
          {["All", "Me", "Pending", "Approved", "Loaded", "Unloaded", "Rejected"].map(t => (
              <button key={t} className={`tab-pill ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>
                  {t} ({getTabCount(t)})
              </button>
          ))}
        </div>

        {loading ? (
            <div style={{textAlign:'center', padding: "100px 0"}}>
               <div className="truck-loader-container" style={{margin: "0 auto"}}>
                   <div className="truck-line"></div>
                   <div className="truck-body">
                       <div className="truck-wheel wheel-1"></div>
                       <div className="truck-wheel wheel-2"></div>
                   </div>
               </div>
               <p style={{marginTop: "30px", fontWeight: "800", color: "var(--gig-black)", letterSpacing: "2px", textTransform: "uppercase"}}>Loading...</p>
            </div>
        ) : currentBookings.length === 0 ? (
            <div style={{textAlign:'center', padding: "80px", background: "var(--gig-white)", borderRadius: "16px", border: "2px dashed var(--gig-light-grey)"}}>
                <p style={{color: "var(--gig-grey)", fontWeight: "700", fontSize: "1.1rem"}}>
                    {globalSearch ? `No Shipments Found matching "${globalSearch}".` : "No Shipments Found for this filter."}
                </p>
            </div>
        ) : viewMode === 'grid' ? (
          <div className="bookings-grid">
            {currentBookings.map(b => (
                <div key={b.id} className="booking-card">
                    <div style={{display:'flex', justifyContent:'space-between', alignItems: "center", marginBottom:'15px', flexWrap: 'nowrap', gap: '15px'}}>
                        <strong 
                            onClick={() => handleCopyRef(b.referenceNo)}
                            style={{fontSize: "1.1rem", fontWeight: "900", letterSpacing: "1px", cursor: "pointer", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: 1}}
                            title="Click to Copy ID"
                        >
                            {b.referenceNo} <i className="fa-regular fa-copy" style={{fontSize: "0.9rem", color: "var(--gig-grey)", marginLeft: "5px", transition: "0.2s"}} onMouseOver={(e) => e.target.style.color = "var(--gig-black)"} onMouseOut={(e) => e.target.style.color = "var(--gig-grey)"}></i>
                        </strong>
                        <span className={`status-badge status-${(b.status || 'Pending').toLowerCase()}`} style={{whiteSpace: "nowrap", padding: "6px 12px", fontSize: "0.7rem", letterSpacing: "1px", flexShrink: 0}}>
                            {getShortStatus(b.status)}
                        </span>
                    </div>
                    
                    <div style={{display: "flex", gap: "10px", marginBottom: "15px", fontSize: "0.85rem", color: "var(--gig-grey)", fontWeight: "700"}}>
                        <span><i className="fa-regular fa-calendar" style={{color: "var(--gig-yellow)", marginRight: "5px"}}></i> Issued: {b.bookingDate ? new Date(b.bookingDate).toLocaleDateString() : (b.timestamp ? new Date(b.timestamp.seconds * 1000).toLocaleDateString() : "N/A")}</span>
                    </div>

                    <div style={{marginBottom: "15px", padding: "10px", backgroundColor: "#f9f9f9", borderRadius: "8px", border: "1px solid var(--gig-light-grey)"}}>
                        <div style={{display: "flex", alignItems: "flex-start", marginBottom: "15px"}}>
                            <i className="fa-solid fa-box" style={{color: "var(--gig-yellow)", marginTop: "4px", marginRight: "10px"}}></i>
                            <div>
                                <strong style={{fontSize: "0.8rem", color: "var(--gig-grey)", textTransform: "uppercase"}}>Supplier (Origin)</strong>
                                <p style={{margin: "2px 0 0 0", fontWeight: "800", color: "var(--gig-black)"}}>{b.supplierCorpName || "Unknown Supplier"}</p>
                                <div style={{margin: "5px 0", fontSize: "0.8rem", color: "var(--gig-grey)", fontWeight: "600", backgroundColor: "var(--gig-white)", padding: "5px 10px", borderRadius: "6px", border: "1px solid var(--gig-light-grey)", display: "inline-block"}}>
                                    <span style={{display: "block", marginBottom: "3px"}}><i className="fa-solid fa-user" style={{color: "var(--gig-yellow)", width: "16px"}}></i> {b.supplierFirstName} {b.supplierLastName}</span>
                                    <span style={{display: "block"}}><i className="fa-solid fa-phone" style={{color: "var(--gig-yellow)", width: "16px"}}></i> {b.supplierContact || b.supplierPhone || "N/A"}</span>
                                </div>
                                <p style={{margin: "0", fontSize: "0.8rem", color: "var(--gig-grey)"}}>{b.loadedArea}</p>
                            </div>
                        </div>
                        <div style={{display: "flex", alignItems: "flex-start"}}>
                            <i className="fa-solid fa-location-dot" style={{color: "var(--gig-black)", marginTop: "4px", marginRight: "10px"}}></i>
                            <div>
                                <strong style={{fontSize: "0.8rem", color: "var(--gig-grey)", textTransform: "uppercase"}}>Client (Destination)</strong>
                                <p style={{margin: "2px 0 0 0", fontWeight: "800", color: "var(--gig-black)"}}>{b.companyName}</p>
                                <div style={{margin: "5px 0", fontSize: "0.8rem", color: "var(--gig-grey)", fontWeight: "600", backgroundColor: "var(--gig-white)", padding: "5px 10px", borderRadius: "6px", border: "1px solid var(--gig-light-grey)", display: "inline-block"}}>
                                    <span style={{display: "block", marginBottom: "3px"}}><i className="fa-solid fa-phone" style={{color: "var(--gig-yellow)", width: "16px"}}></i> {b.contactNumber || "N/A"}</span>
                                    <span style={{display: "block"}}><i className="fa-solid fa-envelope" style={{color: "var(--gig-yellow)", width: "16px"}}></i> {b.distributorEmail || b.clientEmail || "N/A"}</span>
                                </div>
                                <p style={{margin: "0", fontSize: "0.8rem", color: "var(--gig-grey)"}}>{b.unloadedArea}</p>
                            </div>
                        </div>
                    </div>
                    {b.additionalInfo && b.additionalInfo.trim() !== "" && (
                        <div style={{backgroundColor: "var(--gig-white)", padding: "10px", borderRadius: "8px", border: "1px solid var(--gig-light-grey)", marginBottom: "15px", fontSize: "0.85rem", color: "var(--gig-black)"}}>
                            <strong style={{display: "block", marginBottom: "3px", color: "var(--gig-grey)", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.5px"}}>Extra Notes:</strong>
                            {b.additionalInfo}
                        </div>
                    )}

                    {renderActionButtons(b)}
                </div>
            ))}
          </div>
        ) : (
          <div className="admin-table-wrapper">
             <table className="styled-table">
               <thead><tr><th>Ref ID</th><th>Supplier &rarr; Client</th><th>Contact Info</th><th>Route</th><th>Date Issued</th><th>Status</th><th>Actions</th></tr></thead>
               <tbody>
                 {currentBookings.map(b => (
                    <tr key={b.id}>
                      <td 
                          onClick={() => handleCopyRef(b.referenceNo)} 
                          style={{fontWeight: "800", letterSpacing: "1px", cursor: "pointer"}}
                          title="Click to Copy ID"
                      >
                          {b.referenceNo} <i className="fa-regular fa-copy" style={{color: "var(--gig-grey)", marginLeft: "5px", transition: "0.2s"}} onMouseOver={(e) => e.target.style.color = "var(--gig-black)"} onMouseOut={(e) => e.target.style.color = "var(--gig-grey)"}></i>
                      </td>
                      <td style={{fontWeight: "700"}}>
                          <div style={{color: "var(--gig-grey)", fontSize: "0.85rem"}}>{b.supplierCorpName || "Unknown Supplier"}</div>
                          <div style={{color: "var(--gig-black)"}}>&rarr; {b.companyName}</div>
                          {b.additionalInfo && <i className="fa-solid fa-note-sticky" style={{color: "var(--gig-yellow)", marginLeft: "8px"}} title={b.additionalInfo}></i>}
                      </td>
                      <td style={{fontWeight: "600", fontSize: "0.85rem", color: "var(--gig-grey)", lineHeight: "1.6"}}>
                          <div style={{marginBottom: "8px"}}>
                              <span style={{fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "1px", color: "var(--gig-black)"}}>Supplier</span>
                              <div style={{display: "flex", alignItems: "center"}}><i className="fa-solid fa-phone" style={{color: "var(--gig-yellow)", width: "20px"}}></i> <span>{b.supplierContact || b.supplierPhone || "N/A"}</span></div>
                          </div>
                          <div>
                              <span style={{fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "1px", color: "var(--gig-black)"}}>Client</span>
                              <div style={{display: "flex", alignItems: "center"}}><i className="fa-solid fa-phone" style={{color: "var(--gig-yellow)", width: "20px"}}></i> <span>{b.contactNumber || "N/A"}</span></div>
                              <div style={{display: "flex", alignItems: "center"}}><i className="fa-solid fa-envelope" style={{color: "var(--gig-yellow)", width: "20px"}}></i> <span>{b.distributorEmail || b.clientEmail || "N/A"}</span></div>
                          </div>
                      </td>
                      <td style={{fontWeight: "600", color: "var(--gig-grey)", fontSize: "0.85rem", lineHeight: "1.4"}}>
                          {b.loadedArea} <br/><i className="fa-solid fa-arrow-down" style={{color: "var(--gig-yellow)", margin: "2px 0"}}></i><br/> {b.unloadedArea}
                      </td>
                      <td style={{fontWeight: "600", fontSize: "0.85rem", color: "var(--gig-grey)"}}>{b.bookingDate ? new Date(b.bookingDate).toLocaleDateString() : (b.timestamp ? new Date(b.timestamp.seconds * 1000).toLocaleDateString() : "N/A")}</td>
                      <td><span className={`status-badge status-${(b.status || 'Pending').toLowerCase()}`}>{b.status || 'Pending'}</span></td>
                      <td style={{width: "250px"}}>{renderActionButtons(b)}</td>
                    </tr>
                 ))}
               </tbody>
             </table>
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
      </main>
    </>
  );
}
export default Staff;