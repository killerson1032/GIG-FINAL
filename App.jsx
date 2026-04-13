/* =========================================
   1. VARIABLES, RESET & TYPOGRAPHY
   ========================================= */
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&display=swap');

:root {
    --gig-yellow: #FEBF00;
    --gig-grey: #868686;
    --gig-white: #F8F7F7; 
    --gig-black: #000000;
    
    --gig-card-white: #FFFFFF; 
    --gig-light-grey: #EAEAEA;
    --danger-red: #E74C3C;
    --success-green: #2ECC71;
    --warning-orange: #F39C12;
    --accent-blue: #3498db;
    
    --card-radius: 24px;
    --input-radius: 16px;
    --card-shadow: 0 20px 40px rgba(0,0,0,0.04);
    --hover-shadow: 0 30px 60px rgba(0,0,0,0.08);
    --transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

* { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Montserrat', sans-serif; }

body { 
    background-color: var(--gig-white); 
    color: var(--gig-black); 
    display: flex; 
    flex-direction: column; 
    min-height: 100vh; 
    font-size: 0.95rem;
    overflow-x: hidden;
    -webkit-font-smoothing: antialiased;
}

/* =========================================
   2. HEADER, MENU & TRACKING BAR
   ========================================= */
header {
    background-color: rgba(248, 247, 247, 0.85); 
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    color: var(--gig-black);
    padding: 15px 40px;
    display: grid; 
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    border-bottom: 1px solid rgba(0,0,0,0.05);
    position: sticky; top: 0; z-index: 1000;
}

.logo img { height: 80px; width: auto; object-fit: contain; }
.logo h2 { margin: 0; display: flex; align-items: center; gap: 10px; font-weight: 900; letter-spacing: -0.5px; color: var(--gig-black);}
.logo a { text-decoration: none; }

.menu-btn { background: transparent; border: none; color: var(--gig-black); font-size: 1.8rem; cursor: pointer; transition: var(--transition); display: flex; align-items: center; gap: 15px; font-weight: 800; }
.menu-btn:hover { color: var(--gig-yellow); transform: scale(1.05); }

.menu-drawer { position: fixed; top: 0; left: -380px; width: 380px; height: 100vh; background: var(--gig-card-white); box-shadow: 20px 0 50px rgba(0,0,0,0.1); z-index: 10001; transition: left 0.4s cubic-bezier(0.25, 0.8, 0.25, 1); display: flex; flex-direction: column; padding: 40px; }
.menu-drawer.open { left: 0; }
.menu-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; border-bottom: 1px solid var(--gig-light-grey); padding-bottom: 20px; }
.menu-header h2 { margin: 0; font-size: 1.5rem; color: var(--gig-black); font-weight: 900; }
.close-btn { background: var(--gig-white); border: none; width: 45px; height: 45px; border-radius: 50%; cursor: pointer; color: var(--gig-black); transition: var(--transition); display: flex; justify-content: center; align-items: center; font-size: 1.2rem;}
.close-btn:hover { background: var(--danger-red); color: var(--gig-card-white); transform: rotate(90deg); }

.menu-links { display: flex; flex-direction: column; gap: 10px; flex: 1; }
.menu-link { text-decoration: none; color: var(--gig-grey); font-size: 1.1rem; font-weight: 600; display: flex; align-items: center; gap: 20px; padding: 15px 20px; border-radius: 16px; transition: var(--transition); cursor: pointer; background: transparent; border: none; text-align: left;}
.menu-link i { color: var(--gig-yellow); font-size: 1.3rem; width: 25px; text-align: center; transition: var(--transition); }
.menu-link:hover { background-color: var(--gig-white); color: var(--gig-black); transform: translateX(8px); }
.menu-link:hover i { transform: scale(1.2); }

.track-trace { display: flex; align-items: center; background-color: var(--gig-card-white); border-radius: 50px; border: 1px solid var(--gig-light-grey); padding: 6px; transition: var(--transition); width: 100%; max-width: 450px; margin: 0 auto; }
.track-trace:focus-within { border-color: var(--gig-yellow); }
.track-trace i { color: var(--gig-grey); padding: 0 15px 0 20px; font-size: 1.1rem;}
.track-trace input { border: none; outline: none; background: transparent; padding: 10px 5px; width: 100%; font-weight: 600; color: var(--gig-black); font-size: 1rem; }
.track-trace button { background-color: var(--gig-black); color: var(--gig-card-white); border: none; padding: 12px 30px; border-radius: 50px; cursor: pointer; font-weight: 800; text-transform: uppercase; transition: var(--transition); }
.track-trace button:hover { background-color: var(--gig-yellow); color: var(--gig-black); }

.header-actions { display: flex; gap: 20px; align-items: center; justify-content: flex-end; }
.btn-nav { text-decoration: none; color: var(--gig-black); font-weight: 700; transition: var(--transition); display: flex; align-items: center; gap: 8px; }

footer { background-color: var(--gig-black); color: #ffffff; text-align: center; padding: 80px 20px 50px; margin-top: auto; }

/* =========================================
   3. FORMS, BUTTONS & TOASTS
   ========================================= */
.card { background: var(--gig-card-white); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 40px; margin-bottom: 30px; border: 1px solid rgba(0,0,0,0.02); }
h1, h2, h3 { color: var(--gig-black); margin-bottom: 15px; font-weight: 800; }

input, select, textarea { width: 100%; padding: 16px 20px; border: 1px solid var(--gig-light-grey); border-radius: var(--input-radius); background-color: var(--gig-white); transition: var(--transition); font-size: 1rem; color: var(--gig-black); font-weight: 600; outline: none; font-family: inherit;}
input:focus, textarea:focus { border-color: var(--gig-yellow); background-color: var(--gig-card-white); } 

input::-webkit-calendar-picker-indicator { opacity: 1; color: var(--gig-yellow); cursor: pointer; }

input::placeholder, 
textarea::placeholder {
    color: #a1a1aa !important;
    opacity: 1 !important; 
}

.password-wrapper { position: relative; width: 100%; }
.password-wrapper input { padding-right: 50px; }
.password-wrapper i { position: absolute; right: 20px; top: 50%; transform: translateY(-50%); cursor: pointer; color: var(--gig-grey); font-size: 1.2rem; transition: 0.2s;}

.btn-primary { background-color: var(--gig-yellow); color: var(--gig-black); border: none; padding: 18px 40px; border-radius: 50px; font-weight: 800; cursor: pointer; transition: var(--transition); text-transform: uppercase; letter-spacing: 1px; display: inline-flex; justify-content: center; align-items: center; gap: 10px; font-family: inherit;}
.btn-primary:hover { background-color: var(--gig-black); color: var(--gig-yellow); transform: translateY(-3px); } 
.btn-primary:active { transform: scale(0.98); }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

.btn-outline { background-color: transparent; color: var(--gig-black); border: 2px solid var(--gig-light-grey); padding: 15px 30px; border-radius: 50px; font-weight: 700; cursor: pointer; transition: var(--transition); text-transform: uppercase; font-family: inherit;}
.btn-outline:hover { border-color: var(--gig-black); background-color: var(--gig-black); color: var(--gig-card-white); }
.btn-outline:disabled { opacity: 0.4; cursor: not-allowed; transform: none; } 

.btn-logout { background: transparent; border: 2px solid var(--danger-red); color: var(--danger-red); font-weight: 800; text-transform: uppercase; letter-spacing: 1px; cursor: pointer; padding: 10px 20px; border-radius: 50px; transition: var(--transition); font-size: 0.85rem; }
.btn-logout:hover { background-color: var(--danger-red); color: var(--gig-card-white); }

.btn-reject-outline { background: transparent; border: 2px solid var(--gig-light-grey); color: var(--danger-red); border-radius: 12px; cursor: pointer; font-weight: 800; transition: var(--transition); display: flex; align-items: center; justify-content: center; }
.btn-reject-outline:hover { background-color: var(--danger-red); border-color: var(--danger-red); color: var(--gig-card-white); }

.btn-back { display: inline-flex; align-items: center; gap: 10px; padding: 12px 25px; background-color: var(--gig-white); color: var(--gig-black); border: 1px solid var(--gig-light-grey); border-radius: 50px; font-weight: 700; font-size: 0.9rem; text-decoration: none; text-transform: uppercase; letter-spacing: 1px; transition: var(--transition); }
.btn-back:hover { background-color: var(--gig-black); color: var(--gig-yellow); border-color: var(--gig-black); transform: translateX(-5px); }

.input-error { border-color: var(--danger-red) !important; background-color: #FDEDEC !important; }
.input-error:focus { box-shadow: 0 0 0 3px rgba(231, 76, 60, 0.2); }

.toast-notification { position: fixed; top: 40px; right: -400px; padding: 15px 25px; border-radius: 12px; color: white; font-weight: 700; display: flex; align-items: center; gap: 15px; box-shadow: 0 10px 30px rgba(0,0,0,0.15); transition: right 0.4s cubic-bezier(0.16, 1, 0.3, 1); z-index: 10000; font-size: 0.95rem; }
.toast-success { background-color: var(--success-green); }
.toast-error { background-color: var(--danger-red); }
.toast-close { cursor: pointer; opacity: 0.7; transition: 0.2s; margin-left: 10px; }
.toast-close:hover { opacity: 1; }

.floating-feedback-btn { position: fixed; bottom: 40px; right: 40px; background-color: var(--gig-card-white); color: var(--gig-black); border: 1px solid var(--gig-light-grey); padding: 16px 32px; border-radius: 50px; font-weight: 800; cursor: pointer; box-shadow: 0 15px 35px rgba(0,0,0,0.1); z-index: 99; display: flex; align-items: center; gap: 10px; transition: var(--transition); font-size: 1.05rem; }
.floating-feedback-btn i { color: var(--gig-yellow); font-size: 1.3rem; }
.floating-feedback-btn:hover { transform: translateY(-5px); border-color: var(--gig-yellow); }

.modal-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); z-index: 9999; display: flex; justify-content: center; align-items: center; padding: 20px; }
.modal-content { background: var(--gig-card-white); padding: 50px 40px; border-radius: var(--card-radius); text-align: center; max-width: 500px; width: 100%; box-shadow: 0 30px 60px rgba(0,0,0,0.2); animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1); position: relative;}
@keyframes popIn { 0% { transform: scale(0.95) translateY(20px); opacity: 0; } 100% { transform: scale(1) translateY(0); opacity: 1; } }

/* =========================================
   NEW TRUCK LOADER ANIMATION
   ========================================= */
.loading-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(248, 247, 247, 0.95); backdrop-filter: blur(5px); z-index: 10000; display: flex; flex-direction: column; justify-content: center; align-items: center; }

.truck-loader-container { width: 150px; height: 50px; position: relative; display: flex; align-items: center; }
.truck-line { position: absolute; bottom: 0; left: 0; width: 100%; height: 4px; border-bottom: 3px dashed var(--gig-light-grey); animation: moveLine 1s linear infinite; }
.truck-body { position: absolute; bottom: 4px; width: 50px; height: 30px; background-color: var(--gig-black); border-radius: 4px 10px 4px 4px; animation: driveTruck 2s ease-in-out infinite; display: flex; align-items: flex-end; padding-left: 5px; box-shadow: -15px 0 0 -10px var(--gig-yellow), -30px 0 0 -10px var(--gig-yellow); }
.truck-body::after { content: ''; position: absolute; right: 0; top: 5px; width: 15px; height: 25px; background-color: var(--gig-yellow); border-radius: 0 8px 4px 0; }
.truck-wheel { width: 12px; height: 12px; background-color: var(--gig-grey); border-radius: 50%; border: 2px solid white; position: absolute; bottom: -6px; animation: spinWheel 0.5s linear infinite; }
.wheel-1 { left: 8px; }
.wheel-2 { right: 8px; }

@keyframes moveLine { 0% { transform: translateX(0); } 100% { transform: translateX(-20px); } }
@keyframes driveTruck { 
  0% { transform: translateX(-50px) translateY(0px); } 
  50% { transform: translateX(50px) translateY(-2px); } 
  100% { transform: translateX(150px) translateY(0px); } 
}
@keyframes spinWheel { 100% { transform: rotate(360deg); } }

/* =========================================
   NOTIFICATION & PROFILE DROPDOWNS
   ========================================= */
.notif-badge { position: absolute; top: -5px; right: -5px; background-color: var(--danger-red); color: white; width: 22px; height: 22px; border-radius: 50%; font-size: 0.7rem; font-weight: 900; display: flex; justify-content: center; align-items: center; border: 3px solid rgba(248, 247, 247, 1); }
.notif-dropdown { position: absolute; top: 150%; right: 0; width: 340px; background-color: var(--gig-card-white); border-radius: var(--input-radius); box-shadow: 0 20px 50px rgba(0,0,0,0.15); padding: 20px; z-index: 1000; border: 1px solid var(--gig-light-grey); text-align: left; animation: popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1); cursor: default; }
.notif-list-container::-webkit-scrollbar { width: 6px; }
.notif-list-container::-webkit-scrollbar-track { background: var(--gig-white); border-radius: 10px; }
.notif-list-container::-webkit-scrollbar-thumb { background: var(--gig-light-grey); border-radius: 10px; }
.notif-list-container::-webkit-scrollbar-thumb:hover { background: var(--gig-yellow); }

.profile-dropdown {
    position: absolute; 
    top: 150%; 
    right: 0; 
    width: 280px; 
    background-color: var(--gig-card-white); 
    border-radius: var(--input-radius); 
    box-shadow: 0 20px 50px rgba(0,0,0,0.15); 
    padding: 20px; 
    z-index: 1000; 
    border: 1px solid var(--gig-light-grey); 
    text-align: left; 
    animation: popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1); 
    cursor: default;
}

/* =========================================
   4. HOME PAGE (Hero, Cards, Booking)
   ========================================= */

.hero { 
    position: relative; 
    background: url('https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80'); 
    background-size: cover; 
    background-position: center; 
    background-attachment: fixed; 
    text-align: center; 
    padding: 160px 20px 120px; 
    color: var(--gig-card-white); 
    display: flex; 
    justify-content: center;
    overflow: hidden; 
}

.hero::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.65); 
    backdrop-filter: blur(2px); 
    -webkit-backdrop-filter: blur(2px); 
    z-index: 1; 
}

.hero > div, 
.hero-content { 
    position: relative;
    z-index: 2; 
    text-align: center; 
} 

.hero h1 { 
    font-size: 4.5rem; 
    margin-bottom: 20px; 
    color: var(--gig-card-white); 
    letter-spacing: -1.5px; 
    font-weight: 900; 
}

.features-section { padding: 100px 20px; background-color: var(--gig-white); text-align: center; }
.features-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 40px; max-width: 1200px; margin: 0 auto; }
.feature-card { background: var(--gig-card-white); padding: 50px 30px; border-radius: var(--card-radius); box-shadow: var(--card-shadow); border: 1px solid rgba(0,0,0,0.02); transition: var(--transition); }
.feature-card:hover { transform: translateY(-10px); box-shadow: var(--hover-shadow); }
.feature-icon-wrapper { width: 80px; height: 80px; background: var(--gig-white); border-radius: 50%; display: flex; justify-content: center; align-items: center; margin: 0 auto 25px; transition: var(--transition); border: 1px solid var(--gig-light-grey);}
.feature-card:hover .feature-icon-wrapper { background: var(--gig-yellow); border-color: var(--gig-yellow); transform: scale(1.1);}
.feature-icon { font-size: 2.5rem; color: var(--gig-black); }

.booking-container { padding: 100px 20px; max-width: 1700px; margin: 0 auto; }
.booking-wrapper { background: var(--gig-card-white); padding: 60px; border-radius: var(--card-radius); box-shadow: var(--card-shadow); border: 1px solid rgba(0,0,0,0.03); position: relative;}
.section-title { text-align: center; margin-bottom: 50px; }
.underline { width: 80px; height: 6px; background-color: var(--gig-yellow); margin: 15px auto; border-radius: 5px;}

.form-group { margin-bottom: 25px; }
.form-group label { display: block; margin-bottom: 10px; font-weight: 700; color: var(--gig-grey); font-size: 0.85rem; text-transform: uppercase; padding-left: 5px;}
.row { display: flex; gap: 20px; }
.col { flex: 1; }

/* =========================================
   5. DASHBOARDS (ADMIN & STAFF)
   ========================================= */
.dashboard-layout { max-width: 1400px; margin: 60px auto; padding: 0 20px; flex: 1;}
.tabs-container { display: flex; gap: 15px; margin-bottom: 40px; flex-wrap: wrap; }
.tab-pill { padding: 12px 30px; background: var(--gig-card-white); border: 1px solid var(--gig-light-grey); border-radius: 50px; color: var(--gig-grey); cursor: pointer; font-weight: 800; transition: var(--transition); font-size: 0.95rem; }
.tab-pill:hover { border-color: var(--gig-black); color: var(--gig-black); }
.tab-pill.active { background-color: var(--gig-black); color: var(--gig-yellow); border-color: var(--gig-black); }

.admin-table-wrapper { overflow-x: auto; background: var(--gig-card-white); border-radius: var(--card-radius); box-shadow: var(--card-shadow); border: 1px solid rgba(0,0,0,0.02); }
.styled-table { width: 100%; border-collapse: collapse; font-size: 1rem; }
.styled-table th { background-color: rgba(248, 247, 247, 0.5); color: var(--gig-black); text-transform: uppercase; font-size: 0.85rem; font-weight: 800; letter-spacing: 1px; padding: 20px; text-align: left; border-bottom: 2px solid var(--gig-light-grey);}
.styled-table td { padding: 20px; border-bottom: 1px solid var(--gig-light-grey); font-weight: 600; }
.styled-table tbody tr { transition: background-color 0.3s ease; }
.styled-table tbody tr:hover { background-color: #FFFDF5; }

.pagination-container { display: flex; justify-content: center; align-items: center; gap: 20px; margin-top: 40px; }
.pagination-container .btn-outline { padding: 10px 20px; border-radius: 12px; }

.status-badge { padding: 8px 18px; border-radius: 50px; font-weight: 900; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 1px; display: inline-block; }
.status-pending { background-color: #FFF3E0; color: #E65100; border: 1px solid #FF9800; }
.status-approved, .status-loaded { background-color: #E3F2FD; color: #0D47A1; border: 1px solid #2196F3; }
.status-unloaded { background-color: #E8F5E9; color: #1B5E20; border: 1px solid #4CAF50; }
.status-cancelled { background-color: #FFEBEE; color: var(--danger-red); border: 1px solid var(--danger-red); }

.bookings-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 25px; }
.booking-card { background: var(--gig-card-white); border-radius: var(--card-radius); padding: 30px; border: 1px solid rgba(0,0,0,0.03); transition: var(--transition); display: flex; flex-direction: column; justify-content: space-between; box-shadow: var(--card-shadow);}
.booking-card:hover { transform: translateY(-8px); border-color: var(--gig-yellow); } 

.action-btn { flex: 1; padding: 12px 8px; border: none; border-radius: 12px; cursor: pointer; font-weight: 800; font-size: 0.8rem; transition: var(--transition); text-transform: uppercase; display: flex; align-items: center; justify-content: center; gap: 5px;}
.action-btn:hover { filter: brightness(1.1); transform: translateY(-2px); }
.btn-accept { background-color: var(--success-green); color: white; }
.btn-load { background-color: var(--accent-blue); color: white; }
.btn-reject { background-color: var(--danger-red); color: white; }

/* =========================================
   6. TRACKING TIMELINE & LIVE PULSE
   ========================================= */
.tracking-card { background-color: var(--gig-card-white); padding: 50px; border-radius: var(--card-radius); border: 1px solid rgba(0,0,0,0.03); max-width: 900px; margin: -60px auto 80px; position: relative; z-index: 10; box-shadow: var(--card-shadow); }
.timeline { padding: 20px 0; }
.timeline-item { display: flex; gap: 25px; padding-bottom: 40px; position: relative; }
.timeline-item:not(:last-child)::after { content: ''; position: absolute; left: 28px; top: 60px; bottom: -10px; width: 4px; background-color: var(--gig-light-grey); border-radius: 10px;}
.icon-box { width: 60px; height: 60px; border-radius: 50%; background-color: var(--gig-card-white); color: var(--gig-grey); display: flex; align-items: center; justify-content: center; font-size: 1.5rem; z-index: 2; border: 4px solid var(--gig-light-grey); transition: var(--transition);}
.timeline-item.active .icon-box { background-color: var(--gig-yellow); color: var(--gig-black); border-color: var(--gig-card-white); } 

.live-pulse { animation: radarPulse 2s infinite; }
@keyframes radarPulse {
  0% { box-shadow: 0 0 0 0 rgba(254, 191, 0, 0.7); }
  70% { box-shadow: 0 0 0 15px rgba(254, 191, 0, 0); }
  100% { box-shadow: 0 0 0 0 rgba(254, 191, 0, 0); }
}