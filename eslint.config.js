import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { collection, query, where, getDocs, doc, updateDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";

function Tracking() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [trackInput, setTrackInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [shipmentData, setShipmentData] = useState(null);

  // Feedback states
  const [hasConfirmed, setHasConfirmed] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // Cloudinary upload states
  const [isUploading, setIsUploading] = useState(false);
  const [podImageUrl, setPodImageUrl] = useState(null);

  const [toast, setToast] = useState({ show: false, message: "", type: "error" });
  const toastTimeoutRef = useRef(null);

  const showToastMessage = (message, type = "error") => {
    setToast({ show: true, message, type });
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast({ show: false, message: "", type: "error" }), 3500);
  };

  useEffect(() => {
    const refID = searchParams.get("ref");
    if (refID) {
      setTrackInput(refID);
      searchShipment(refID);
    }
    return () => { if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current); };
  }, [searchParams]);

  const handleTrack = (e) => {
    e.preventDefault();
    if (trackInput.trim()) navigate(`/tracking?ref=${trackInput.trim()}`);
  };

  const searchShipment = async (referenceNo) => {
    setLoading(true); setError(false); setShipmentData(null); 
    setHasConfirmed(false); setFeedbackSubmitted(false); setRating(0); setFeedbackText("");
    setPodImageUrl(null); // Reset image on new search
    
    try {
      const q = query(collection(db, "bookings"), where("referenceNo", "==", referenceNo.trim()));
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
          setError(true);
      } else {
          querySnapshot.forEach((document) => setShipmentData({ id: document.id, ...document.data() }));
      }
    } catch (err) { setError(true); } 
    finally { setLoading(false); }
  };

  // Upload image to Cloudinary
  const handlePodUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsUploading(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "gig_pod_preset"); 
    formData.append("cloud_name", "dqgazjbhj"); 

    try {
      const response = await fetch(
        "https://api.cloudinary.com/v1_1/dqgazjbhj/image/upload", 
        { method: "POST", body: formData }
      );
      const data = await response.json();
      
      setPodImageUrl(data.secure_url);
      showToastMessage("Image uploaded!", "success");
    } catch (error) {
      showToastMessage("Failed to upload image.", "error");
    } finally {
      setIsUploading(false);
    }
  };

  // Submit feedback and save image URL to Firestore
  const handleFeedbackSubmit = async () => {
      setLoading(true);
      try {
          await updateDoc(doc(db, "bookings", shipmentData.id), {
              clientConfirmed: true,
              clientRating: rating,
              clientFeedback: feedbackText,
              podImage: podImageUrl || null // Save URL to booking
          });

          await addDoc(collection(db, "feedback"), {
              referenceNo: shipmentData.referenceNo,
              clientName: shipmentData.companyName,
              rating: rating,
              message: feedbackText || "No written review provided.",
              podImage: podImageUrl || null, // Save URL to feedback log
              timestamp: serverTimestamp()
          });

          setFeedbackSubmitted(true);
          showToastMessage("Thank you for your feedback!", "success");
          setShipmentData(prev => ({...prev, clientConfirmed: true, podImage: podImageUrl}));
      } catch(err) {
          showToastMessage("Error submitting feedback.", "error");
      } finally {
          setLoading(false);
      }
  };

  const renderTimeline = () => {
    if (!shipmentData) return null;

    let createdDateStr = "Processing...";
    if (shipmentData.timestamp) {
        try {
            const dateObj = shipmentData.timestamp.toDate ? shipmentData.timestamp.toDate() : new Date(shipmentData.timestamp.seconds * 1000);
            createdDateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
        } catch (e) { createdDateStr = "Recently Initiated"; }
    }

    const hasLogs = shipmentData.trackingLogs && shipmentData.trackingLogs.length > 0;
    const firstLogDate = hasLogs ? new Date(shipmentData.trackingLogs[0].date).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : "Pending Dispatch Sync";
    const lastLogDate = hasLogs ? new Date(shipmentData.trackingLogs[shipmentData.trackingLogs.length - 1].date).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : "Recently Updated";

    const isApproved = shipmentData.status === "Approved" || shipmentData.status === "Loaded" || shipmentData.status === "Unloaded";
    const isDelivered = shipmentData.status === "Unloaded";
    const isCancelled = shipmentData.status === "Cancelled";

    return (
      <div className="timeline">
        <h3 style={{ marginBottom: "40px", fontSize: "1.8rem", letterSpacing: "-1px", fontWeight: "900", color: "var(--gig-black)" }}>
            <i className="fa-solid fa-satellite-dish" style={{color: "var(--gig-yellow)", marginRight: "12px"}}></i> Live Telemetry
        </h3>
        
        <div className="timeline-item active">
          <div className={`icon-box ${!isApproved && !isCancelled ? 'live-pulse' : ''}`}>
             <i className="fa-solid fa-file-signature"></i>
          </div>
          <div className="timeline-content">
            <h4 style={{margin: "0 0 5px 0", fontWeight: "800", fontSize: "1.1rem"}}>Request Initiated</h4>
            <span style={{ color: "var(--gig-grey)", fontSize: "0.85rem", fontWeight: "600" }}><i className="fa-regular fa-clock" style={{marginRight: "5px"}}></i> {createdDateStr}</span>
          </div>
        </div>

        {!isCancelled ? (
            <div className={`timeline-item ${isApproved ? "active" : ""}`}>
              <div className={`icon-box ${isApproved && !hasLogs && !isDelivered ? 'live-pulse' : ''}`}>
                 <i className="fa-solid fa-user-shield"></i>
              </div>
              <div className="timeline-content">
                <h4 style={{ color: isApproved ? "var(--gig-black)" : "var(--gig-grey)", margin: "0 0 5px 0", fontWeight: "800", fontSize: "1.1rem" }}>
                    {isApproved ? "Approved & Dispatched" : "Awaiting Dispatch Approval"}
                </h4>
                {isApproved && (
                    <div style={{ color: "var(--gig-grey)", fontSize: "0.85rem", fontWeight: "600", marginTop: "5px" }}>
                        <span style={{ display: "block", marginBottom: "3px" }}><i className="fa-regular fa-clock" style={{color: "var(--gig-yellow)", marginRight: "5px"}}></i> {firstLogDate}</span>
                        {shipmentData.assignedTo && <span><i className="fa-solid fa-check-circle" style={{color: "var(--success-green)", marginRight: "5px"}}></i> Authorized by: {shipmentData.assignedTo}</span>}
                    </div>
                )}
              </div>
            </div>
        ) : (
            <div className="timeline-item active" style={{borderLeft: "none", paddingBottom: 0}}>
              <div className="icon-box" style={{backgroundColor: "var(--danger-red)", color: "white", borderColor: "transparent"}}><i className="fa-solid fa-ban"></i></div>
              <div className="timeline-content">
                  <h4 style={{color: "var(--danger-red)", margin: "0 0 5px 0", fontWeight: "900", fontSize: "1.1rem"}}>SHIPMENT CANCELLED</h4>
                  <div style={{ color: "var(--gig-grey)", fontSize: "0.85rem", fontWeight: "600" }}>
                      <span style={{ display: "block", marginBottom: "3px" }}><i className="fa-regular fa-clock" style={{color: "var(--danger-red)", marginRight: "5px"}}></i> {lastLogDate}</span>
                      <span>Reason: {shipmentData.cancelReason || "No specific reason provided."}</span>
                  </div>
              </div>
            </div>
        )}

        {!isCancelled && hasLogs && shipmentData.trackingLogs.map((log, index) => {
          const logDate = new Date(log.date).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
          const isLastLog = index === shipmentData.trackingLogs.length - 1;
          
          return (
            <div className="timeline-item active" key={index}>
              <div className={`icon-box ${isLastLog && !isDelivered ? 'live-pulse' : ''}`}><i className="fa-solid fa-truck-fast"></i></div>
              <div className="timeline-content">
                  <h4 style={{margin: "0 0 5px 0", fontWeight: "800", fontSize: "1.1rem"}}>{log.detail}</h4>
                  <div style={{ color: "var(--gig-grey)", fontSize: "0.85rem", fontWeight: "600" }}>
                      <span style={{display: "block", marginBottom: "3px"}}><i className="fa-regular fa-clock" style={{color: "var(--gig-yellow)", marginRight: "5px"}}></i> {logDate}</span>
                  </div>
              </div>
            </div>
          )
        })}

        {isDelivered && (
           <div className="timeline-item active" style={{ borderLeft: "none", paddingBottom: 0 }}>
             <div className="icon-box live-pulse" style={{ backgroundColor: "var(--success-green)", color: "white", borderColor: "transparent" }}>
                <i className="fa-solid fa-box-open"></i>
             </div>
             <div className="timeline-content">
                 <h4 style={{ color: "var(--success-green)", margin: "0 0 5px 0", fontWeight: "900", fontSize: "1.2rem" }}>DELIVERED / UNLOADED</h4>
                 <div style={{ color: "var(--gig-grey)", fontSize: "0.85rem", fontWeight: "600", marginBottom: "20px" }}>
                     <span style={{display: "block", marginBottom: "3px"}}><i className="fa-regular fa-clock" style={{color: "var(--success-green)", marginRight: "5px"}}></i> Received on: {lastLogDate}</span>
                     <span>Asset successfully reached destination.</span>
                 </div>

                 {(shipmentData.clientConfirmed || feedbackSubmitted) ? (
                    <div>
                        <div style={{display: "inline-flex", alignItems: "center", gap: "8px", padding: "12px 25px", backgroundColor: "#E8F5E9", color: "var(--success-green)", borderRadius: "50px", fontWeight: "800", fontSize: "0.9rem", border: "1px solid #C8E6C9", marginBottom: "15px"}}>
                            <i className="fa-solid fa-check-double"></i> Receipt Confirmed & Rated
                        </div>
                        {/* Show uploaded image if it exists */}
                        {shipmentData.podImage && (
                            <div>
                                <p style={{fontSize: "0.85rem", fontWeight: "800", color: "var(--gig-grey)", marginBottom: "5px", textTransform: "uppercase"}}>Proof of Delivery</p>
                                <img src={shipmentData.podImage} alt="POD" style={{width: "100%", maxWidth: "250px", borderRadius: "8px", border: "1px solid var(--gig-light-grey)"}} />
                            </div>
                        )}
                    </div>
                 ) : !hasConfirmed ? (
                    <button className="btn-primary" onClick={() => setHasConfirmed(true)} style={{padding: "14px 30px", fontSize: "0.9rem"}}>
                        <i className="fa-solid fa-clipboard-check" style={{marginRight: "8px"}}></i> CONFIRM RECEIPT
                    </button>
                 ) : (
                    <div className="card" style={{padding: "30px", margin: "0", border: "2px solid var(--gig-light-grey)", boxShadow: "none", animation: "popIn 0.3s ease-out"}}>
                        <h4 style={{margin: "0 0 15px 0", fontSize: "1.1rem", fontWeight: "800"}}>Confirm & Rate Delivery</h4>
                        
                        {/* Image upload section */}
                        <div style={{marginBottom: "20px"}}>
                            <input
                                type="file"
                                accept="image/*"
                                id="pod-upload"
                                style={{ display: "none" }}
                                onChange={handlePodUpload}
                                disabled={isUploading}
                            />
                            <label htmlFor="pod-upload" className="btn-outline" style={{display: "block", textAlign: "center", padding: "10px", cursor: isUploading ? "not-allowed" : "pointer"}}>
                                {isUploading ? "UPLOADING..." : "📸 UPLOAD PROOF (OPTIONAL)"}
                            </label>
                            {podImageUrl && (
                                <img src={podImageUrl} alt="Preview" style={{width: "100%", borderRadius: "8px", marginTop: "10px", maxHeight: "150px", objectFit: "cover"}} />
                            )}
                        </div>

                        <div style={{display: "flex", gap: "8px", marginBottom: "20px", fontSize: "2rem", cursor: "pointer", justifyContent: "center"}}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <i 
                                    key={star}
                                    className={star <= (hoverRating || rating) ? "fa-solid fa-star" : "fa-regular fa-star"} 
                                    style={{color: star <= (hoverRating || rating) ? "var(--gig-yellow)" : "var(--gig-light-grey)", transition: "0.2s transform"}}
                                    onMouseEnter={() => setHoverRating(star)}
                                    onMouseLeave={() => setHoverRating(0)}
                                    onClick={() => setRating(star)}
                                ></i>
                            ))}
                        </div>

                        <textarea 
                            rows="3" 
                            placeholder="Optional: Tell us about the service..." 
                            value={feedbackText} 
                            onChange={(e) => setFeedbackText(e.target.value)}
                            style={{marginBottom: "20px", fontSize: "0.95rem", padding: "15px", width: "100%", boxSizing: "border-box", borderRadius: "8px", border: "1px solid var(--gig-light-grey)"}}
                        ></textarea>
                        
                        <div style={{display: "flex", gap: "10px"}}>
                            <button className="btn-primary" onClick={handleFeedbackSubmit} disabled={rating === 0 || loading || isUploading} style={{flex: 1}}>SUBMIT</button>
                            <button className="btn-outline" onClick={() => setHasConfirmed(false)} style={{flex: 1}}>CANCEL</button>
                        </div>
                    </div>
                 )}
             </div>
           </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div className={`toast-notification ${toast.type === "error" ? "toast-error" : "toast-success"}`} style={{ right: toast.show ? "20px" : "-400px" }}>
        <span><i className={`fa-solid ${toast.type === "error" ? "fa-circle-exclamation" : "fa-circle-check"}`}></i> {toast.message}</span>
        <i className="fa-solid fa-xmark toast-close" onClick={() => setToast({show: false})}></i>
      </div>

      {loading && (
        <div className="loading-overlay">
           <div className="truck-loader-container">
               <div className="truck-line"></div>
               <div className="truck-body">
                   <div className="truck-wheel wheel-1"></div>
                   <div className="truck-wheel wheel-2"></div>
               </div>
           </div>
           <p style={{marginTop: "30px", fontWeight: "800", color: "var(--gig-black)", letterSpacing: "2px", textTransform: "uppercase"}}>Connecting...</p>
        </div>
      )}

      {/* NEW INTEGRATED HEADER (Replaces Hero) */}
      <section style={{ maxWidth: "1200px", margin: "60px auto 0 auto", padding: "0 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "10px" }}>
            <div style={{ backgroundColor: "var(--gig-yellow)", width: "50px", height: "50px", borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--gig-black)", fontSize: "1.5rem", boxShadow: "0 4px 15px rgba(252, 186, 0, 0.3)" }}>
                <i className="fa-solid fa-location-crosshairs"></i>
            </div>
            <div>
                <h1 style={{ fontSize: "2.5rem", fontWeight: "900", letterSpacing: "-1.5px", margin: 0, color: "var(--gig-black)", textTransform: "uppercase" }}>Asset Locator</h1>
                <p style={{ color: "var(--gig-grey)", fontWeight: "700", fontSize: "0.9rem", margin: 0, textTransform: "uppercase", letterSpacing: "2px" }}>Real-Time Fleet Visibility</p>
            </div>
        </div>
        <hr style={{ border: "none", height: "1px", backgroundColor: "var(--gig-light-grey)", margin: "30px 0" }} />
      </section>

      <section className="dashboard-layout" style={{ maxWidth: "1200px", marginTop: "20px", paddingBottom: "80px" }}>
        
        <div style={{marginBottom: "30px"}}>
            <Link to="/" className="btn-back"><i className="fa-solid fa-arrow-left"></i> Back to Main Site</Link>
        </div>

        {error && (
          <div style={{ background: '#FDEDEC', padding: '80px 40px', borderRadius: '24px', color: 'var(--danger-red)', textAlign: 'center', border: "1px solid rgba(231, 76, 60, 0.2)", maxWidth: "600px", margin: "40px auto" }}>
            <i className="fa-solid fa-satellite" style={{ fontSize: "5rem", marginBottom: "25px", opacity: 0.8 }}></i>
            <h2 style={{fontWeight: "900", fontSize: "2.2rem", margin: "0 0 15px 0", letterSpacing: "-1px"}}>Signal Lost</h2>
            <p style={{fontWeight: "600", color: "var(--gig-black)", fontSize: "1.1rem"}}>We couldn't locate this asset in the system. Please verify your Reference ID.</p>
          </div>
        )}

        {shipmentData && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "40px", alignItems: "start" }}>
              
              <div className="card" style={{margin: 0, padding: "50px", border: "1px solid var(--gig-light-grey)", boxShadow: "0 10px 30px rgba(0,0,0,0.02)" }}>
                 <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "40px", paddingBottom: "30px", borderBottom: "2px dashed var(--gig-light-grey)"}}>
                     <div>
                         <p style={{ fontSize: "0.85rem", color: "var(--gig-grey)", fontWeight: "800", textTransform: "uppercase", margin: "0 0 5px 0", letterSpacing: "1px" }}>System Reference</p>
                         <h2 style={{ color: "var(--gig-black)", margin: "0 0 15px 0", letterSpacing: "2px", fontSize: "2.8rem", fontWeight: "900" }}>{shipmentData.referenceNo}</h2>
                         <span className={`status-badge status-${(shipmentData.status || 'Pending').toLowerCase()}`}>{shipmentData.status || 'Pending'}</span>
                     </div>
                 </div>

                 <div style={{ marginBottom: "40px" }}>
                    <p style={{ fontSize: "0.85rem", color: "var(--gig-grey)", fontWeight: "800", textTransform: "uppercase", marginBottom: "8px", letterSpacing: "1px" }}><i className="fa-regular fa-building" style={{color: "var(--gig-yellow)", marginRight: "8px"}}></i> Corporate Client</p>
                    <h4 style={{ fontSize: "1.4rem", margin: 0, fontWeight: "800" }}>{shipmentData.companyName}</h4>
                 </div>

                 <div style={{ backgroundColor: "#fafafa", padding: "35px", borderRadius: "20px", marginBottom: "40px", border: "1px solid var(--gig-light-grey)" }}>
                    <div style={{marginBottom: "20px"}}>
                        <p style={{ fontSize: "0.8rem", color: "var(--gig-grey)", fontWeight: "800", textTransform: "uppercase", margin: "0 0 8px 0", letterSpacing: "1px" }}>Origin</p>
                        <h4 style={{ margin: 0, fontSize: "1.1rem", fontWeight: "700", lineHeight: "1.5" }}>{shipmentData.loadedArea}</h4>
                    </div>
                    <div style={{paddingLeft: "15px", borderLeft: "3px dashed var(--gig-yellow)", margin: "15px 0", height: "30px"}}></div>
                    <div>
                        <p style={{ fontSize: "0.8rem", color: "var(--gig-grey)", fontWeight: "800", textTransform: "uppercase", margin: "0 0 8px 0", letterSpacing: "1px" }}>Destination</p>
                        <h4 style={{ margin: 0, fontSize: "1.1rem", fontWeight: "700", lineHeight: "1.5" }}>{shipmentData.unloadedArea}</h4>
                    </div>
                 </div>

                 {(shipmentData.driverName || shipmentData.deliveryDateTime) && shipmentData.status !== "Cancelled" && (
                    <div style={{ display: "flex", gap: "15px", flexWrap: "wrap" }}>
                      {shipmentData.driverName && (
                          <div style={{ flex: 1, minWidth: "150px", padding: "20px", borderRadius: "16px", backgroundColor: "white", border: "1px solid var(--gig-light-grey)" }}>
                              <p style={{ fontSize: "0.8rem", color: "var(--gig-grey)", fontWeight: "800", textTransform: "uppercase", margin: "0 0 8px 0" }}><i className="fa-solid fa-id-card" style={{marginRight: "5px"}}></i> Assigned Driver</p>
                              <p style={{ fontWeight: "800", fontSize: "1.1rem", margin: 0, color: "var(--gig-black)" }}>{shipmentData.driverName}</p>
                          </div>
                      )}
                      {shipmentData.deliveryDateTime && (
                          <div style={{ flex: 1, minWidth: "150px", padding: "20px", borderRadius: "16px", backgroundColor: "white", border: "1px solid var(--gig-light-grey)" }}>
                              <p style={{ fontSize: "0.8rem", color: "var(--gig-grey)", fontWeight: "800", textTransform: "uppercase", margin: "0 0 8px 0" }}><i className="fa-solid fa-clock" style={{marginRight: "5px"}}></i> Est. Arrival</p>
                              <p style={{ fontWeight: "900", fontSize: "1.1rem", margin: 0, color: "var(--success-green)" }}>
                                 {new Date(shipmentData.deliveryDateTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </p>
                          </div>
                      )}
                    </div>
                 )}
              </div>

              <div style={{height: "100%"}}>
                  {renderTimeline()}
              </div>

          </div>
        )}
      </section>
    </>
  );
}

export default Tracking;