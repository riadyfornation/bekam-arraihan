const fs = require('fs');

// 1. Process customer.html
let custHtml = fs.readFileSync('public/customer.html', 'utf8');

// Replace Leaflet attribution in CSS
if (!custHtml.includes('.leaflet-control-attribution { display: none !important; }')) {
  custHtml = custHtml.replace(
    '</style>',
    `  /* Hide Leaflet watermark, attribution bar, and Ukrainian flag link */
    .leaflet-control-attribution,
    .leaflet-control-attribution a,
    .leaflet-control-attribution svg {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
      height: 0 !important;
      width: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
    }
  </style>`
  );
}

// Ensure attributionControl: false in L.map calls in customer.html
custHtml = custHtml.replace(
  /locationPickerMapInstance = L\.map\('locationPickerMap', \{[\s\n]*zoomControl: false/g,
  `locationPickerMapInstance = L.map('locationPickerMap', {\n            zoomControl: false,\n            attributionControl: false`
);
custHtml = custHtml.replace(
  /pickupMapInstance = L\.map\('pickupMap', \{[\s\n]*zoomControl: false/g,
  `pickupMapInstance = L.map('pickupMap', {\n            zoomControl: false,\n            attributionControl: false`
);
custHtml = custHtml.replace(
  /trackingMapInstance = L\.map\('trackingMap', \{[\s\n]*zoomControl: false/g,
  `trackingMapInstance = L.map('trackingMap', {\n            zoomControl: false,\n            attributionControl: false`
);

// Clean up mojibake in DEFAULT_SERVICES
custHtml = custHtml.replace(/icon: "ðŸ©¸",/g, `icon: '<i class="fa-solid fa-droplet text-red-500 text-2xl"></i>',`);
custHtml = custHtml.replace(/icon: "ðŸ“–",/g, `icon: '<i class="fa-solid fa-book-quran text-emerald-600 text-2xl"></i>',`);
custHtml = custHtml.replace(/icon: "âš¡",/g, `icon: '<i class="fa-solid fa-bolt text-amber-500 text-2xl"></i>',`);
custHtml = custHtml.replace(/icon: "ðŸŒ¿",/g, `icon: '<i class="fa-solid fa-leaf text-emerald-500 text-2xl"></i>',`);
custHtml = custHtml.replace(/icon: "ðŸ ›",/g, `icon: '<i class="fa-solid fa-shield-virus text-teal-600 text-2xl"></i>',`);
custHtml = custHtml.replace(/icon: "ðŸ§ ",/g, `icon: '<i class="fa-solid fa-brain text-purple-500 text-2xl"></i>',`);

// Update modalSrvEmoji HTML and JS
custHtml = custHtml.replace(
  '<span class="text-2xl" id="modalSrvEmoji">ðŸ©¸</span>',
  '<span class="text-2xl" id="modalSrvEmoji"><i class="fa-solid fa-droplet text-red-500"></i></span>'
);
custHtml = custHtml.replace(
  "document.getElementById('modalSrvEmoji').innerText = selectedService.icon;",
  "document.getElementById('modalSrvEmoji').innerHTML = selectedService.icon;"
);

// Clean up ratings in customer.html
custHtml = custHtml.replace(
  '<div class="font-extrabold text-amber-500 text-sm">â­  4.96</div>',
  '<div class="font-extrabold text-amber-500 text-sm flex items-center justify-end"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>4.96</div>'
);
custHtml = custHtml.replace(
  '<div class="text-xs font-black text-amber-500 mt-0.5" id="tDetailRating">â  4.96 / 5.0</div>',
  '<div class="text-xs font-black text-amber-500 mt-0.5 flex items-center justify-center" id="tDetailRating"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>4.96 / 5.0</div>'
);
custHtml = custHtml.replace(
  '<span class="text-amber-500 text-[10px]">â­ â­ â­ â­ â­ </span>',
  '<span class="text-amber-400 text-[10px]"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></span>'
);
custHtml = custHtml.replace(
  /<div class="text-xs font-bold text-amber-500">â­  \$\{t\.rating\}<\/div>/g,
  '<div class="text-xs font-bold text-amber-500 flex items-center"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>${t.rating}</div>'
);
custHtml = custHtml.replace(
  /if \(ratingEl && targetTh\.rating\) ratingEl\.innerText = `â­  \$\{targetTh\.rating\} \/ 5\.0`;/g,
  'if (ratingEl && targetTh.rating) ratingEl.innerHTML = `<i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>${targetTh.rating} / 5.0`;'
);

// Review tags in customer.html
custHtml = custHtml.replace(
  '>âœ¨ Sangat Bersih & Steril</button>',
  '><i class="fa-solid fa-sparkles text-amber-400 mr-1"></i>Sangat Bersih & Steril</button>'
);
custHtml = custHtml.replace(
  '>ðŸ¤  Ramah & Sesuai Syar\'i</button>',
  '><i class="fa-solid fa-handshake text-emerald-500 mr-1"></i>Ramah & Sesuai Syar\'i</button>'
);
custHtml = custHtml.replace(
  '>â ±ï¸  Datang Tepat Waktu</button>',
  '><i class="fa-solid fa-clock text-blue-500 mr-1"></i>Datang Tepat Waktu</button>'
);
custHtml = custHtml.replace(
  '>ðŸ’† Keluhan Sakit Mereda</button>',
  '><i class="fa-solid fa-heart-pulse text-rose-500 mr-1"></i>Keluhan Sakit Mereda</button>'
);

// Miscellaneous symbols
custHtml = custHtml.replace(/â€¢/g, '•');
custHtml = custHtml.replace(/âœ“/g, '✓');
custHtml = custHtml.replace(/ðŸ“·/g, '📷');
custHtml = custHtml.replace(/â˜…â˜…â˜…â˜…â˜…/g, '★★★★★');

fs.writeFileSync('public/customer.html', custHtml, 'utf8');
console.log('Processed customer.html');

// 2. Process therapist.html
let thHtml = fs.readFileSync('public/therapist.html', 'utf8');

// Replace Leaflet attribution in CSS
if (!thHtml.includes('.leaflet-control-attribution { display: none !important; }')) {
  thHtml = thHtml.replace(
    '</style>',
    `  /* Hide Leaflet watermark, attribution bar, and Ukrainian flag link */
    .leaflet-control-attribution,
    .leaflet-control-attribution a,
    .leaflet-control-attribution svg {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
      height: 0 !important;
      width: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
    }
  </style>`
  );
}

// Ensure attributionControl: false in L.map in therapist.html
thHtml = thHtml.replace(
  /navMapInstance = L\.map\('navMap', \{[\s\n]*zoomControl: false/g,
  `navMapInstance = L.map('navMap', {\n            zoomControl: false,\n            attributionControl: false`
);

// Ratings in therapist.html
thHtml = thHtml.replace(/<span class="text-amber-400">â­  4\.96<\/span>/g, '<span class="text-amber-400 flex items-center"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>4.96</span>');
thHtml = thHtml.replace(/<div class="font-extrabold text-amber-400 text-xs mt-0\.5">â­  4\.96<\/div>/g, '<div class="font-extrabold text-amber-400 text-xs mt-0.5 flex items-center justify-center"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>5.0</div>');
thHtml = thHtml.replace(/Detail &bull; â  5\.0/g, 'Detail &bull; <i class="fa-solid fa-star text-amber-400 mr-0.5"></i>5.0');
thHtml = thHtml.replace(/id="pDetailRating">â  5\.0 \/ 5\.0/g, 'id="pDetailRating"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>5.0 / 5.0');
thHtml = thHtml.replace(/4\.98 <span class="text-xs">â˜…<\/span>/g, '4.98 <i class="fa-solid fa-star text-amber-400 text-xs"></i>');
thHtml = thHtml.replace(/â˜…â˜…â˜…â˜…â˜… \(5\.0\)/g, '★★★★★ (5.0)');

// Symbols in therapist.html
thHtml = thHtml.replace(/Tinggi ðŸ”¥/g, 'Tinggi <i class="fa-solid fa-fire text-amber-400 ml-1"></i>');
thHtml = thHtml.replace(/ðŸ”” Tes Dering/g, '<i class="fa-solid fa-bell text-emerald-400 mr-1"></i> Tes Dering');
thHtml = thHtml.replace(/â€¢/g, '•');
thHtml = thHtml.replace(/âœ“/g, '✓');
thHtml = thHtml.replace(/ðŸ“·/g, '📷');

fs.writeFileSync('public/therapist.html', thHtml, 'utf8');
console.log('Processed therapist.html');

// 3. Process admin.html
let admHtml = fs.readFileSync('public/admin.html', 'utf8');
if (!admHtml.includes('.leaflet-control-attribution { display: none !important; }')) {
  admHtml = admHtml.replace(
    '</style>',
    `  /* Hide Leaflet watermark and attribution */
    .leaflet-control-attribution,
    .leaflet-control-attribution a,
    .leaflet-control-attribution svg {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
      height: 0 !important;
      width: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
    }
  </style>`
  );
  admHtml = admHtml.replace(
    /mapInstance = L\.map\('adminMap', \{[\s\n]*zoomControl: true/g,
    `mapInstance = L.map('adminMap', {\n        zoomControl: true,\n        attributionControl: false`
  );
  fs.writeFileSync('public/admin.html', admHtml, 'utf8');
  console.log('Processed admin.html');
}
