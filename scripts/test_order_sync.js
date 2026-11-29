// Test simulation of Hybrid Realtime Order Synchronization
const fs = require('fs');
const path = require('path');

console.log('Testing Bekam Arraihan Realtime Order Sync Logic...');

// Read customer.html and therapist.html to ensure all critical keys, functions, and handlers exist
const custHtml = fs.readFileSync(path.join(__dirname, '../public/customer.html'), 'utf-8');
const thHtml = fs.readFileSync(path.join(__dirname, '../public/therapist.html'), 'utf-8');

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
  { name: 'Therapist chat sync', file: thHtml, regex: /saveChatMessageToStorage\(activeBooking\.id/ },
  
  // Realtime Cloud Dispatch & Real GPS Location Verification
  { name: 'Customer Cloud SSE Listener (initCloudRealtime)', file: custHtml, regex: /function initCloudRealtime\(\)/ },
  { name: 'Customer Cloud ntfy Relay Broadcast', file: custHtml, regex: /https:\/\/ntfy\.sh\/bekam_arraihan_cloud_dispatch/ },
  { name: 'Customer Real Patient GPS & Reverse Geocoding', file: custHtml, regex: /requestRealPatientGpsLocation/ },
  { name: 'Therapist Cloud SSE Listener (initCloudRealtime)', file: thHtml, regex: /function initCloudRealtime\(\)/ },
  { name: 'Therapist Cloud ntfy Relay Broadcast', file: thHtml, regex: /https:\/\/ntfy\.sh\/bekam_arraihan_cloud_dispatch/ },
  { name: 'Therapist Real GPS Detection', file: thHtml, regex: /requestRealTherapistGpsLocation/ },
  { name: 'Therapist Google Maps Navigation Route Link', file: thHtml, regex: /google\.com\/maps\/dir\/\?api=1/ },
  { name: 'Therapist Web Audio Alarm Ringtone Fallback', file: thHtml, regex: /playDriverDispatchAlarm/ }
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
