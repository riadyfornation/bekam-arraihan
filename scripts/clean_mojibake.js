const fs = require('fs');

function cleanFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let lines = content.split(/\r?\n/);
  let changed = 0;

  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];

    // Customer specific ratings
    if (l.includes('font-extrabold text-amber-500 text-sm') && l.includes('4.96')) {
      lines[i] = '            <div class="font-extrabold text-amber-500 text-sm flex items-center justify-end"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>4.96</div>';
      changed++;
      continue;
    }
    if (l.includes('id="tDetailRating"')) {
      lines[i] = '            <div class="text-xs font-black text-amber-500 mt-0.5 flex items-center justify-center" id="tDetailRating"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>4.96 / 5.0</div>';
      changed++;
      continue;
    }
    if (l.includes('text-amber-500 text-[10px]') && (l.includes('â') || l.includes('4.96') || l.includes('5.0') || l.includes('⭐'))) {
      lines[i] = '              <span class="text-amber-400 text-[10px]"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></span>';
      changed++;
      continue;
    }
    if (l.includes('text-xs font-bold text-amber-500') && l.includes('t.rating')) {
      lines[i] = '            <div class="text-xs font-bold text-amber-500 flex items-center"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>${t.rating}</div>';
      changed++;
      continue;
    }
    if (l.includes('targetTh.rating') && l.includes('ratingEl.innerText')) {
      lines[i] = '        if (ratingEl && targetTh.rating) ratingEl.innerHTML = `<i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>${targetTh.rating} / 5.0`;';
      changed++;
      continue;
    }

    // Therapist specific ratings
    if (l.includes('text-amber-400') && l.includes('4.96') && l.includes('span')) {
      lines[i] = '              <span class="text-amber-400 flex items-center"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>4.96</span>';
      changed++;
      continue;
    }
    if (l.includes('metricTodayOrders') && lines[i-3] && lines[i-3].includes('Rating Mitra')) {
      // line is near Rating Mitra
    }
    if (l.includes('Rating Mitra')) {
      if (lines[i+1] && lines[i+1].includes('text-amber-400')) {
        lines[i+1] = '          <div class="font-extrabold text-amber-400 text-xs mt-0.5 flex items-center justify-center" id="metricMitraRating"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>5.0</div>';
        changed++;
      }
    }
    if (l.includes('Detail &bull;') && (l.includes('5.0') || l.includes('â'))) {
      lines[i] = '                <span class="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center">Detail &bull; <i class="fa-solid fa-star text-amber-400 mr-0.5 text-[8px]"></i>5.0</span>';
      changed++;
      continue;
    }
    if (l.includes('id="pDetailRating"')) {
      lines[i] = '              <div class="text-xs font-black text-amber-400 mt-0.5 flex items-center justify-center" id="pDetailRating"><i class="fa-solid fa-star text-amber-400 mr-1 text-xs"></i>5.0 / 5.0</div>';
      changed++;
      continue;
    }
  }

  fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
  console.log(`Cleaned ${filePath}, lines updated: ${changed}`);
}

cleanFile('public/customer.html');
cleanFile('public/therapist.html');
