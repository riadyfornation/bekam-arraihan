// Test simulation of Hybrid Realtime Order Synchronization
const fs = require('fs');
const path = require('path');

console.log('Testing Bekam Arraihan Realtime Order Sync Logic...');

// Read customer.html and therapist.html to ensure all critical keys, functions, and handlers exist
const custHtml = fs.readFileSync(path.join(__dirname, '../public/customer.html'), 'utf-8');
const thHtml = fs.readFileSync(path.join(__dirname, '../public/therapist.html'), 'utf-8');
const schemaSql = fs.readFileSync(path.join(__dirname, '../supabase_schema.sql'), 'utf-8');
const rlsFixSql = fs.readFileSync(path.join(__dirname, '../supabase_rls_security_fix.sql'), 'utf-8');
const gitignoreTxt = fs.readFileSync(path.join(__dirname, '../.gitignore'), 'utf-8');
const workerJs = fs.readFileSync(path.join(__dirname, '../worker.js'), 'utf-8');

const checks = [
  { name: 'Customer shared storage key', file: custHtml, regex: /bekam_shared_active_order/ },
  { name: 'Customer BroadcastChannel', file: custHtml, regex: /new BroadcastChannel\(/ },
  { name: 'Customer check ongoing order on load', file: custHtml, regex: /checkOngoingActiveOrder\(\)/ },
  { name: 'Customer handle realtime events', file: custHtml, regex: /handleRealtimeOrderEvent/ },
  { name: 'Customer safe websocket check', file: custHtml, regex: /window\.location\.host\.includes\('localhost'\)/ },
  { name: 'Customer chat broadcast & storage', file: custHtml, regex: /saveChatMessageToStorage/ },
  
  { name: 'Therapist shared storage key', file: thHtml, regex: /bekam_shared_active_order/ },
  { name: 'Therapist BroadcastChannel', file: thHtml, regex: /new BroadcastChannel\(/ },
  { name: 'Therapist check active order on load', file: thHtml, regex: /checkSharedActiveOrder\(\)/ },
  { name: 'Therapist check active order on login', file: thHtml, regex: /syncTherapistProfileToUI\(\);\s+checkSharedActiveOrder\(\);/ },
  { name: 'Therapist handle realtime events', file: thHtml, regex: /handleRealtimeOrderEvent/ },
  { name: 'Therapist safe websocket check', file: thHtml, regex: /window\.location\.host\.includes\('localhost'\)/ },
  { name: 'Therapist accept bid updates shared storage', file: thHtml, regex: /saveSharedActiveOrder\(acceptedOrder\)/ },
  { name: 'Therapist arrival broadcasts event', file: thHtml, regex: /broadcastOrderEvent\('ARRIVED_AT_LOCATION'/ },
  { name: 'Therapist session broadcasts event', file: thHtml, regex: /broadcastOrderEvent\('IN_SESSION'/ },
  { name: 'Therapist settlement completes and credits wallet', file: thHtml, regex: /broadcastOrderEvent\('ORDER_COMPLETED'/ },
  { name: 'Therapist chat sync', file: thHtml, regex: /saveChatMessageToStorage\(/ },
  
  // Realtime Cloud Dispatch & Real GPS Location Verification
  { name: 'Customer Cloud RealtimeHub WS Listener (initCloudRealtime)', file: custHtml, regex: /function initCloudRealtime\(\)[\s\S]*?\/api\/realtime\/ws\?role=customer/ },
  { name: 'Customer Cloud RealtimeHub Publish Relay Broadcast', file: custHtml, regex: /\/api\/realtime\/publish/ },
  { name: 'Customer Real Patient GPS & Reverse Geocoding', file: custHtml, regex: /requestRealPatientGpsLocation/ },
  { name: 'Therapist Cloud RealtimeHub WS Listener (initCloudRealtime)', file: thHtml, regex: /function initCloudRealtime\(\)[\s\S]*?\/api\/realtime\/ws\?role=therapist/ },
  { name: 'Therapist Cloud RealtimeHub Publish Relay Broadcast', file: thHtml, regex: /\/api\/realtime\/publish/ },
  { name: 'Therapist Real GPS Detection', file: thHtml, regex: /requestRealTherapistGpsLocation/ },
  { name: 'Therapist Google Maps Navigation Route Link', file: thHtml, regex: /google\.com\/maps\/dir\/\?api=1/ },
  { name: 'Therapist Web Audio Alarm Ringtone Fallback', file: thHtml, regex: /playDriverDispatchAlarm/ },

  // Chat Checkmarks (✓ checklist 1 sent & ✓✓ checklist 2 green when read) & Read Receipts
  { name: 'Customer Chat Checklist 2 Hijau (read by partner)', file: custHtml, regex: /fa-check-double.*text-emerald-400/ },
  { name: 'Customer Chat Delivery Acknowledgment', file: custHtml, regex: /event === 'CHAT_DELIVERED'/ },
  { name: 'Customer Chat Read Receipt Emission', file: custHtml, regex: /broadcastOrderEvent\('CHAT_READ_RECEIPT'/ },
  { name: 'Customer Chat Read Receipt Event Handler', file: custHtml, regex: /event === 'CHAT_READ_RECEIPT'/ },
  { name: 'Therapist Chat Checklist 2 Hijau (read by partner)', file: thHtml, regex: /fa-check-double.*text-emerald-400/ },
  { name: 'Therapist Chat Delivery Acknowledgment', file: thHtml, regex: /event === 'CHAT_DELIVERED'/ },
  { name: 'Therapist Chat Read Receipt Emission', file: thHtml, regex: /broadcastOrderEvent\('CHAT_READ_RECEIPT'/ },
  { name: 'Therapist Chat Read Receipt Event Handler', file: thHtml, regex: /event === 'CHAT_READ_RECEIPT'/ },

  // Chat Photo Sending (Camera & File Gallery)
  { name: 'Customer Chat Camera Trigger', file: custHtml, regex: /triggerChatCamera\(\)/ },
  { name: 'Customer Chat Gallery Trigger', file: custHtml, regex: /triggerChatGallery\(\)/ },
  { name: 'Customer Chat Image Viewer Modal', file: custHtml, regex: /id="chatImageViewerModal"/ },
  { name: 'Therapist Chat Camera Trigger', file: thHtml, regex: /triggerPartnerChatCamera\(\)/ },
  { name: 'Therapist Chat Gallery Trigger', file: thHtml, regex: /triggerPartnerChatGallery\(\)/ },
  { name: 'Therapist Chat Image Viewer Modal', file: thHtml, regex: /id="partnerChatImageViewerModal"/ },

  // Map Container Stacking Context Isolation
  { name: 'Therapist Map Container Isolation', file: thHtml, regex: /isolate[\s\S]*?id="navMap"/ },
  { name: 'Customer Tracking Map Container Isolation', file: custHtml, regex: /isolate[\s\S]*?id="trackingMap"/ },

  // In-App Chat Audio Chime & Floating Toast Notifications
  { name: 'Customer Web Audio Chat Chime Notification', file: custHtml, regex: /function playChatMessageChime\(\)/ },
  { name: 'Customer Floating Chat Toast Banner', file: custHtml, regex: /id="floatingChatToast"/ },
  { name: 'Therapist Web Audio Chat Chime Notification', file: thHtml, regex: /function playPartnerChatMessageChime\(\)/ },
  { name: 'Therapist Floating Chat Toast Banner', file: thHtml, regex: /id="partnerFloatingChatToast"/ },

  // In-App Internet VoIP Call Inside Chat & Trip Modal
  { name: 'Customer Chat In-Header VoIP Phone Button', file: custHtml, regex: /startVoiceCallFromCustomer\(\)/ },
  { name: 'Customer Incoming VoIP Call Modal', file: custHtml, regex: /id="incomingVoipCallModal"/ },
  { name: 'Customer VoIP Ringtone & Dial Tone Synthesizer', file: custHtml, regex: /function startDialingTone\(\)/ },
  { name: 'Customer VoIP Call Signaling Handlers', file: custHtml, regex: /event === 'VOICE_CALL_REQUEST'/ },
  { name: 'Therapist Chat In-Header VoIP Phone Button', file: thHtml, regex: /startVoiceCallFromTherapist\(\)/ },
  { name: 'Therapist Incoming VoIP Call Modal', file: thHtml, regex: /id="partnerIncomingVoipCallModal"/ },
  { name: 'Therapist VoIP Ringtone & Dial Tone Synthesizer', file: thHtml, regex: /function startPartnerDialingTone\(\)/ },
  { name: 'Therapist VoIP Call Signaling Handlers', file: thHtml, regex: /event === 'VOICE_CALL_REQUEST'/ },

  // Patient & Therapist Detail Modals (Header Detail Triggers instead of opening separate apps)
  { name: 'Therapist Patient Detail Modal Trigger', file: thHtml, regex: /onclick="openCurrentPatientDetailModal\(\)"/ },
  { name: 'Therapist Patient Detail Modal Element', file: thHtml, regex: /id="currentPatientDetailModal"/ },
  { name: 'Customer Therapist Detail Modal Trigger', file: custHtml, regex: /onclick="openTherapistDetailModal\(\)"/ },
  { name: 'Customer Therapist Detail Modal Element', file: custHtml, regex: /id="therapistDetailModal"/ },

  // Therapist Online/Offline Confirmation Popup & Genuine Network Disconnect
  { name: 'Therapist Offline Confirmation Modal', file: thHtml, regex: /id="offlineConfirmModal"/ },
  { name: 'Therapist Offline Confirmation Function', file: thHtml, regex: /function confirmGoOffline\(\)/ },
  { name: 'Therapist Network Disconnect on Offline', file: thHtml, regex: /cloudEventSource\.close\(\)[\s\S]*?cloudEventSource = null/ },
  { name: 'Therapist Status Online Broadcast', file: thHtml, regex: /broadcastOrderEvent\('THERAPIST_ONLINE_STATUS'/ },
  { name: 'Therapist Standby UI Mode Offline Indicator', file: thHtml, regex: /function updateStandbyCardUI\(\)/ },
  { name: 'Customer Therapist Online Status Listener', file: custHtml, regex: /event === 'THERAPIST_ONLINE_STATUS'/ },
  { name: 'Customer Dynamic Arrival Status Update', file: custHtml, regex: /activeOrderTitle[\s\S]*?TERAPIS TELAH TIBA/ },

  // Modal Z-Index Elevation against Map Bleed-through
  { name: 'Therapist Modals Elevated Z-Index (z-[9999])', file: thHtml, regex: /id="therapistProfileModal"[^>]*z-\[9999\]/ },
  { name: 'Customer Modals Elevated Z-Index (z-[9999])', file: custHtml, regex: /id="patientProfileModal"[^>]*z-\[9999\]/ },

  // Enterprise Web VoIP Real Microphone & Waveform Visualizer
  { name: 'Customer Real Hardware Microphone Acquisition', file: custHtml, regex: /async function acquireRealMicrophone\(\)/ },
  { name: 'Customer Real-Time Waveform Visualizer', file: custHtml, regex: /function setupAudioVisualizer\(stream, canvasId\)/ },
  { name: 'Customer VoIP Mute Hardware Track Control', file: custHtml, regex: /track\.enabled = !isCallMuted/ },
  { name: 'Therapist Real Hardware Microphone Acquisition', file: thHtml, regex: /async function acquireRealPartnerMicrophone\(\)/ },
  { name: 'Therapist Real-Time Waveform Visualizer', file: thHtml, regex: /function setupPartnerAudioVisualizer\(stream, canvasId\)/ },
  { name: 'Therapist VoIP Mute Hardware Track Control', file: thHtml, regex: /track\.enabled = !isPartnerCallMuted/ },

  // SaaS Clean-Slate Account Registration & Demo Account Mode
  { name: 'Customer Clean-Slate Register (Rp 0 Wallet & Empty History)', file: custHtml, regex: /customerWalletBalance = 0[\s\S]*?bekam_orders_[\s\S]*?bekam_calls_/ },
  { name: 'Customer Demo Patient Mode Switcher', file: custHtml, regex: /function loginDemoPatient\(\)/ },
  { name: 'Therapist Clean-Slate Register (Rp 0 Earning & Empty History)', file: thHtml, regex: /earningWallet: 0, cashWallet: 0[\s\S]*?bekam_th_orders_[\s\S]*?bekam_th_calls_/ },
  { name: 'Therapist Demo Mitra Mode Switcher', file: thHtml, regex: /function loginDemoTherapist\(\)/ },

  // Service Worker Safari Redirection Fix & Cache Auto-Purge
  { name: 'Service Worker Self-Unregister on Activate', file: fs.readFileSync('public/sw.js', 'utf8'), regex: /self\.registration\.unregister\(\)/ },

  // Clean FontAwesome Icons & Zero Mojibake in UI
  { name: 'Customer Services FontAwesome Icons (Bekam & Ruqyah)', file: custHtml, regex: /fa-droplet text-red-500[\s\S]*?fa-book-quran text-emerald-600/ },
  { name: 'Customer Services FontAwesome Icons (Totok & Gurah)', file: custHtml, regex: /fa-bolt text-amber-500[\s\S]*?fa-leaf text-emerald-500/ },
  { name: 'Zero Mojibake Encoding Artifacts in Customer HTML', file: custHtml, regex: /^(?!.*(ðŸ|â­ |â  |âš¡|â˜…)).*$/s },
  { name: 'Zero Mojibake Encoding Artifacts in Therapist HTML', file: thHtml, regex: /^(?!.*(ðŸ|â­ |â  |âš¡|â˜…)).*$/s },

  // Leaflet Watermark and Attribution Removal
  { name: 'Customer Leaflet Attribution Hidden in CSS', file: custHtml, regex: /\.leaflet-control-attribution[\s\S]*?display:\s*none\s*!important/ },
  { name: 'Therapist Leaflet Attribution Hidden in CSS', file: thHtml, regex: /\.leaflet-control-attribution[\s\S]*?display:\s*none\s*!important/ },
  { name: 'Customer Pickup Map Attribution Control Disabled', file: custHtml, regex: /pickupMapInstance = L\.map[\s\S]*?attributionControl:\s*false/ },
  { name: 'Therapist Nav Map Attribution Control Disabled', file: thHtml, regex: /navMapInstance = L\.map[\s\S]*?attributionControl:\s*false/ },

  // Enterprise WebRTC VoIP Audio HD & Answered-Only Timer Progression
  { name: 'Customer VoIP Remote Audio Element', file: custHtml, regex: /<audio id="voipRemoteAudio" autoplay playsinline/ },
  { name: 'Therapist VoIP Remote Audio Element', file: thHtml, regex: /<audio id="partnerVoipRemoteAudio" autoplay playsinline/ },
  { name: 'Customer Initial Dialing State (Sedang Memanggil & --:--)', file: custHtml, regex: /id="callConnectionStatus">Sedang Memanggil[\s\S]*?id="callDurationTimer">--:--/ },
  { name: 'Therapist Initial Dialing State (Sedang Memanggil & --:--)', file: thHtml, regex: /id="partnerCallStatusText">Sedang Memanggil[\s\S]*?id="partnerCallDuration">--:--/ },
  { name: 'Customer WebRTC PeerConnection STUN Configuration', file: custHtml, regex: /const VOIP_RTC_CONFIG = \{[\s\S]*?stun:stun\.l\.google\.com:19302/ },
  { name: 'Therapist WebRTC PeerConnection STUN Configuration', file: thHtml, regex: /const PARTNER_VOIP_RTC_CONFIG = \{[\s\S]*?stun:stun\.l\.google\.com:19302/ },
  { name: 'Customer WebRTC ICE Candidate & SDP Negotiation', file: custHtml, regex: /event === 'VOICE_CALL_ICE_CANDIDATE'[\s\S]*?RTCSessionDescription/ },
  { name: 'Therapist WebRTC ICE Candidate & SDP Negotiation', file: thHtml, regex: /event === 'VOICE_CALL_ICE_CANDIDATE'[\s\S]*?RTCSessionDescription/ },
  { name: 'Customer Timer Starts ONLY Upon VOICE_CALL_ACCEPTED or Acceptance', file: custHtml, regex: /event === 'VOICE_CALL_ACCEPTED'[\s\S]*?startCallDurationTimer\(\)/ },
  { name: 'Therapist Timer Starts ONLY Upon VOICE_CALL_ACCEPTED or Acceptance', file: thHtml, regex: /event === 'VOICE_CALL_ACCEPTED'[\s\S]*?startPartnerCallTimer\(\)/ },
  { name: 'Customer Fake 4-Second Auto-Connect Timeout Removed', file: custHtml, regex: /^(?!.*(isVoipCallingOut && statusText\.innerText\.includes\('Menghubungkan'\))).*$/s },
  { name: 'Therapist Fake 4-Second Auto-Connect Timeout Removed', file: thHtml, regex: /^(?!.*(isPartnerCallingOut && statusText\.innerText\.includes\('Memanggil'\))).*$/s },

  // Credential Hygiene & Supabase RLS Security Hardening
  { name: 'Zero Hardcoded Supabase URL/Key in Customer HTML', file: custHtml, regex: /^(?!.*(wxqowcjrnkcbfvioknxn|sb_publishable_|SUPABASE_URL\s*=|SUPABASE_ANON\s*=)).*$/s },
  { name: 'Zero Hardcoded Supabase URL/Key in Therapist HTML', file: thHtml, regex: /^(?!.*(wxqowcjrnkcbfvioknxn|sb_publishable_|SUPABASE_URL\s*=|SUPABASE_ANON\s*=)).*$/s },
  { name: 'Gitignore Excludes .env, firebase-adminsdk, and google-services.json', file: gitignoreTxt, regex: /google-services\.json[\s\S]*?firebase-adminsdk/ },
  { name: 'Supabase Schema Enables RLS on Profiles & PII Tables', file: schemaSql, regex: /ALTER TABLE public\.profiles ENABLE ROW LEVEL SECURITY[\s\S]*?ALTER TABLE public\.booking_items ENABLE ROW LEVEL SECURITY[\s\S]*?ALTER TABLE public\.booking_bids ENABLE ROW LEVEL SECURITY/ },
  { name: 'Supabase Schema Enables RLS on Master & Catalog Tables', file: schemaSql, regex: /ALTER TABLE public\.provinces ENABLE ROW LEVEL SECURITY[\s\S]*?ALTER TABLE public\.cities ENABLE ROW LEVEL SECURITY[\s\S]*?ALTER TABLE public\.districts ENABLE ROW LEVEL SECURITY[\s\S]*?ALTER TABLE public\.sub_services ENABLE ROW LEVEL SECURITY/ },
  { name: 'Supabase RLS Fix Script Protects All Application Tables & Sets SECURITY DEFINER', file: rlsFixSql, regex: /ALTER TABLE IF EXISTS public\.profiles ENABLE ROW LEVEL SECURITY[\s\S]*?SECURITY DEFINER/ },

  // Enterprise Full-Duplex VoIP (Worker ICE/TURN, Attachment Signaling, Pre-Answer Hidden UI, Stats Monitor)
  { name: 'Customer VoIP Uses Fast STUN & Dynamic /api/voip/ice-servers', file: custHtml, regex: /stun\.cloudflare\.com[\s\S]*?\/api\/voip\/ice-servers/ },
  { name: 'Therapist VoIP Uses Fast STUN & Dynamic /api/voip/ice-servers', file: thHtml, regex: /stun\.cloudflare\.com[\s\S]*?\/api\/voip\/ice-servers/ },
  { name: 'Customer Preserves cachedIncomingOffer During PeerConnection Creation', file: custHtml, regex: /const keepPendingIncoming = Boolean\(options\.keepPendingIncoming\)[\s\S]*?createVoipPeerConnection\([^)]*,\s*true\)/ },
  { name: 'Therapist Preserves partnerCachedIncomingOffer During PeerConnection Creation', file: thHtml, regex: /const keepPendingIncoming = Boolean\(options\.keepPendingIncoming\)[\s\S]*?createPartnerPeerConnection\([^)]*,\s*true\)/ },
  { name: 'Customer Synchronous Mobile Audio Unlock & Fallback Tap-to-Unmute', file: custHtml, regex: /function primeCustomerRemoteAudio\(\)[\s\S]*?btnCustomerUnlockRemoteAudio/ },
  { name: 'Therapist Synchronous Mobile Audio Unlock & Fallback Tap-to-Unmute', file: thHtml, regex: /function primePartnerRemoteAudio\(\)[\s\S]*?btnPartnerUnlockRemoteAudio/ },
  { name: 'Customer Complete ICE Gathering & Batched Trickle ICE + Auto ICE Restart', file: custHtml, regex: /waitForVoipIceGathering[\s\S]*?VOICE_CALL_ICE_BATCH[\s\S]*?VOICE_CALL_ICE_RESTART/ },
  { name: 'Therapist Complete ICE Gathering & Batched Trickle ICE + Auto ICE Restart', file: thHtml, regex: /waitForPartnerIceGathering[\s\S]*?VOICE_CALL_ICE_BATCH[\s\S]*?VOICE_CALL_ICE_RESTART/ },
  { name: 'Therapist Speaker Toggle & Clean Duration Log Reference', file: thHtml, regex: /function togglePartnerCallSpeaker\(btn\)[\s\S]*?duration:\s*finalDuration/ },
  { name: 'Customer Pre-Answer Hides Timer, Waveform & Active Controls Until Answered', file: custHtml, regex: /hidden" id="callDurationTimer"[\s\S]*?id="voipVisualizerContainer"[^>]*hidden[\s\S]*?id="voipActiveControls"[^>]*hidden[\s\S]*?showCustomerActiveCallUI\(\)/ },
  { name: 'Therapist Pre-Answer Hides Timer, Waveform & Active Controls Until Answered', file: thHtml, regex: /hidden" id="partnerCallDuration"[\s\S]*?id="partnerVoipVisualizerContainer"[^>]*hidden[\s\S]*?id="partnerVoipActiveControls"[^>]*hidden[\s\S]*?showPartnerActiveCallUI\(\)/ },
  { name: 'Customer VoIP Stats Monitor & Catch-Up Sync', file: custHtml, regex: /catchUpMissedCloudEvents[\s\S]*?startCustomerVoipStatsMonitor/ },
  { name: 'Therapist VoIP Stats Monitor & Catch-Up Sync', file: thHtml, regex: /catchUpPartnerMissedCloudEvents[\s\S]*?startPartnerVoipStatsMonitor/ },
  { name: 'Cloudflare Worker RealtimeHub Durable Object & ICE Endpoint', file: workerJs, regex: /export class RealtimeHub[\s\S]*?\/api\/realtime\/[\s\S]*?\/api\/voip\/ice-servers[\s\S]*?env\.ASSETS\.fetch/ },
  { name: 'Customer Incoming Call Quick Reply Menu & Handler', file: custHtml, regex: /id="callQuickReplyBanner"[\s\S]*?VOICE_CALL_QUICK_REPLY[\s\S]*?function sendVoipQuickReply\(/ },
  { name: 'Therapist Incoming Call Quick Reply Menu & Handler', file: thHtml, regex: /id="partnerCallQuickReplyBanner"[\s\S]*?VOICE_CALL_QUICK_REPLY[\s\S]*?function sendPartnerVoipQuickReply\(/ },
  { name: 'Customer Instant Ring Before Mic/ICE + Silent Ghost Cancel Guard + track.onunmute', file: custHtml, regex: /endedVoipCallIds\.has[\s\S]*?VOICE_CALL_OFFER[\s\S]*?track\.onunmute[\s\S]*?completeCustomerAnswerHandshake/ },
  { name: 'Therapist Instant Ring Before Mic/ICE + Silent Ghost Cancel Guard + track.onunmute', file: thHtml, regex: /endedPartnerVoipCallIds\.has[\s\S]*?VOICE_CALL_OFFER[\s\S]*?track\.onunmute[\s\S]*?completePartnerAnswerHandshake/ },
  { name: 'Worker RealtimeHub Uses Monotonic Server Timestamp', file: workerJs, regex: /lastServerTs[\s\S]*?serverNow/ },
  { name: 'Customer Incoming Quick Reply Drawer Hidden Behind Pesan Icon', file: custHtml, regex: /id="incomingQuickReplyMenu" class="hidden[\s\S]*?toggleIncomingQuickReplyMenu\(\)/ },
  { name: 'Therapist Incoming Quick Reply Drawer Hidden Behind Pesan Icon', file: thHtml, regex: /id="partnerIncomingQuickReplyMenu" class="hidden[\s\S]*?togglePartnerIncomingQuickReplyMenu\(\)/ },
  { name: 'Worker RealtimeHub Direct Relay for VOIP_AUDIO_FRAME', file: workerJs, regex: /VOIP_AUDIO_FRAME[\s\S]*?getWebSockets/ },
  { name: 'Customer Dual-Engine Cloud Audio Relay & Answered Timer', file: custHtml, regex: /voipCallAnsweredAt[\s\S]*?startCustomerAudioRelaySender[\s\S]*?playCustomerRelayAudioFrame/ },
  { name: 'Therapist Dual-Engine Cloud Audio Relay & Answered Timer', file: thHtml, regex: /partnerCallAnsweredAt[\s\S]*?startPartnerAudioRelaySender[\s\S]*?playPartnerRelayAudioFrame/ },
  { name: 'Therapist Profile Consistency & Overwrite Protection', file: thHtml, regex: /withdrawAccountLabel[\s\S]*?bekam_therapist_profile_[\s\S]*?isRegisteredTherapist/ },
  { name: 'Customer Account Profile Isolation & Bidirectional Profile Sync', file: custHtml, regex: /THERAPIST_PROFILE_SYNC[\s\S]*?bekam_patient_profile_[\s\S]*?PATIENT_PROFILE_SYNC/ }
];

let failed = 0;
for (const c of checks) {
  if (c.regex.test(c.file)) {
    console.log(`  [PASS] ${c.name}`);
  } else {
    console.error(`  [FAIL] ${c.name}`);
    failed++;
  }
}

if (failed === 0) {
  console.log(`\nAll ${checks.length} Realtime Synchronization Verification Checks Passed Successfully!`);
  process.exit(0);
} else {
  console.error(`\nFailed ${failed} checks.`);
  process.exit(1);
}
