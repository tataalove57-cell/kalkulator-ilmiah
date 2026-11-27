const layar = document.getElementById('layar');
const expressionDisplay = document.getElementById('expression');
const daftarRiwayat = document.getElementById('daftar-riwayat');
const angleModeButton = document.getElementById('angle-mode');

let ekspresi = '';
let riwayat = [];
let memori = null;
let angleMode = 'DEG';
let selesaiDihitung = false;

function formatTampilan(teks) {
  return teks
    .replaceAll('*', '×')
    .replaceAll('/', '÷')
    .replaceAll('-', '−');
}

function perbaruiLayar() {
  const tampilan = formatTampilan(ekspresi);
  layar.value = tampilan || '0';
}

function masukkanNilai(nilai) {
  if (selesaiDihitung) {
    if (/^[0-9.(πe]$/.test(nilai) || nilai === '.') {
      ekspresi = '';
    }
  }
  expressionDisplay.textContent = '';
  selesaiDihitung = false;

  const terakhir = ekspresi.slice(-1);
  const operator = ['+', '-', '*', '/', '^'];
  if (operator.includes(nilai) && operator.includes(terakhir)) {
    if (nilai === '-' && terakhir !== '-') ekspresi += nilai;
    else ekspresi = ekspresi.slice(0, -1) + nilai;
  } else {
    if (/^[0-9.]$/.test(nilai) && ekspresi.endsWith(')')) ekspresi += '*';
    if (nilai === '.') {
      const angkaTerakhir = ekspresi.match(/(?:\d+\.?\d*|\.\d+)$/);
      if (angkaTerakhir && angkaTerakhir[0].includes('.')) return;
      if (!angkaTerakhir) ekspresi += '0';
    }
    ekspresi += nilai;
  }
  perbaruiLayar();
}

function masukkanKurung(tipe) {
  expressionDisplay.textContent = '';
  selesaiDihitung = false;
  if (tipe === 'open') {
    if (/[\d)]$/.test(ekspresi)) ekspresi += '*';
    ekspresi += '(';
  } else {
    const buka = (ekspresi.match(/\(/g) || []).length;
    const tutup = (ekspresi.match(/\)/g) || []).length;
    if (buka > tutup && /[\d)]$/.test(ekspresi)) ekspresi += ')';
  }
  perbaruiLayar();
}

function masukkanKonstanta(nilai) {
  if (selesaiDihitung) ekspresi = '';
  expressionDisplay.textContent = '';
  selesaiDihitung = false;
  if (/[\d)]$/.test(ekspresi)) ekspresi += '*';
  ekspresi += nilai === 'pi' ? '(π)' : '(e)';
  perbaruiLayar();
}

function bersihkanLayar() {
  ekspresi = '';
  selesaiDihitung = false;
  expressionDisplay.textContent = '';
  perbaruiLayar();
}

function bersihkanMasukan() {
  if (!ekspresi || selesaiDihitung) {
    bersihkanLayar();
    return;
  }

  const angkaTerakhir = ekspresi.match(/(?:\d+\.?\d*|\.\d+)$/);
  if (angkaTerakhir) {
    ekspresi = ekspresi.slice(0, -angkaTerakhir[0].length);
  } else if (ekspresi.endsWith('(')) {
    ekspresi = ekspresi.replace(/[a-z]+\($/, '');
  } else if (ekspresi.endsWith(')')) {
    let kedalaman = 0;
    let buka = -1;
    for (let i = ekspresi.length - 1; i >= 0; i--) {
      if (ekspresi[i] === ')') kedalaman++;
      if (ekspresi[i] === '(' && --kedalaman === 0) {
        buka = i;
        break;
      }
    }
    if (buka !== -1) {
      const fungsi = ekspresi.slice(0, buka).match(/[a-z]+$/);
      ekspresi = ekspresi.slice(0, fungsi ? buka - fungsi[0].length : buka);
    } else {
      ekspresi = ekspresi.slice(0, -1);
    }
  }
  selesaiDihitung = false;
  expressionDisplay.textContent = '';
  perbaruiLayar();
}

function ubahTanda() {
  if (!ekspresi) return;
  const angkaTerakhir = ekspresi.match(/(?:\d+\.?\d*|\.\d+)$/);
  if (!angkaTerakhir) return;
  const awal = ekspresi.length - angkaTerakhir[0].length;
  const awalan = ekspresi.slice(0, awal);
  const suku = angkaTerakhir[0];
  const operatorTerakhir = awalan.slice(-1);

  if (operatorTerakhir === '-') {
    ekspresi = awalan.slice(0, -1) + '+' + suku;
  } else if (operatorTerakhir === '+') {
    ekspresi = awalan.slice(0, -1) + '-' + suku;
  } else if (!operatorTerakhir || /[*/^(]/.test(operatorTerakhir)) {
    ekspresi = awalan + '-' + suku;
  } else {
    ekspresi = awalan + '-' + suku;
  }
  expressionDisplay.textContent = '';
  selesaiDihitung = false;
  perbaruiLayar();
}

function hapusSatu() {
  ekspresi = ekspresi.slice(0, -1);
  expressionDisplay.textContent = '';
  selesaiDihitung = false;
  perbaruiLayar();
}

function tokenize(teks) {
  const tokens = [];
  let posisi = 0;
  while (posisi < teks.length) {
    const char = teks[posisi];
    if (/\s/.test(char)) {
      posisi++;
    } else if (/\d|\./.test(char)) {
      const hasil = teks.slice(posisi).match(/^(?:\d+\.?\d*|\.\d+)/);
      if (!hasil) throw new Error('Angka tidak valid');
      tokens.push({ tipe: 'number', nilai: Number(hasil[0]) });
      posisi += hasil[0].length;
    } else if (char === 'π') {
      tokens.push({ tipe: 'number', nilai: Math.PI });
      posisi++;
    } else if (char === 'e') {
      tokens.push({ tipe: 'number', nilai: Math.E });
      posisi++;
    } else if ('+-*/^()'.includes(char)) {
      tokens.push({ tipe: char, nilai: char });
      posisi++;
    } else {
      const nama = teks.slice(posisi).match(/^([a-z]+)/)?.[1];
      if (!nama) throw new Error('Ekspresi tidak valid');
      tokens.push({ tipe: 'function', nilai: nama });
      posisi += nama.length;
    }
  }
  return tokens;
}

function hitungEkspresi(teks) {
  const tokens = tokenize(teks);
  let posisi = 0;

  function primary() {
    const token = tokens[posisi++];
    if (!token) throw new Error('Ekspresi tidak lengkap');
    if (token.tipe === 'number') return token.nilai;
    if (token.tipe === '(') {
      const nilai = tambahKurang();
      if (tokens[posisi]?.tipe !== ')') throw new Error('Kurung tidak lengkap');
      posisi++;
      return nilai;
    }
    if (token.tipe === 'function') {
      if (tokens[posisi]?.tipe !== '(') throw new Error('Nama fungsi membutuhkan kurung');
      posisi++;
      const nilai = tambahKurang();
      if (tokens[posisi]?.tipe !== ')') throw new Error('Kurung fungsi tidak lengkap');
      posisi++;
      return fungsiIlmiah(token.nilai, nilai);
    }
    throw new Error('Ekspresi tidak valid');
  }

  function unary() {
    if (tokens[posisi]?.tipe === '+') {
      posisi++;
      return unary();
    }
    if (tokens[posisi]?.tipe === '-') {
      posisi++;
      return -unary();
    }
    return pangkat();
  }

  function pangkat() {
    const kiri = primary();
    if (tokens[posisi]?.tipe === '^') {
      posisi++;
      return Math.pow(kiri, unary());
    }
    return kiri;
  }

  function kaliBagi() {
    let nilai = unary();
    while (tokens[posisi]?.tipe === '*' || tokens[posisi]?.tipe === '/') {
      const operator = tokens[posisi++].tipe;
      const kanan = unary();
      if (operator === '/' && kanan === 0) throw new Error('Tidak bisa dibagi nol');
      nilai = operator === '*' ? nilai * kanan : nilai / kanan;
    }
    return nilai;
  }

  function tambahKurang() {
    let nilai = kaliBagi();
    while (tokens[posisi]?.tipe === '+' || tokens[posisi]?.tipe === '-') {
      const operator = tokens[posisi++].tipe;
      const kanan = kaliBagi();
      nilai = operator === '+' ? nilai + kanan : nilai - kanan;
    }
    return nilai;
  }

  const hasil = tambahKurang();
  if (posisi !== tokens.length) throw new Error('Ekspresi tidak valid');
  if (!Number.isFinite(hasil)) throw new Error('Hasil tidak valid');
  return hasil;
}

function toRadians(nilai) {
  return angleMode === 'DEG' ? nilai * Math.PI / 180 : nilai;
}

function factorial(nilai) {
  if (!Number.isInteger(nilai) || nilai < 0) throw new Error('Faktorial hanya untuk bilangan bulat positif');
  if (nilai > 170) throw new Error('Faktorial terlalu besar');
  let hasil = 1;
  for (let i = 2; i <= nilai; i++) hasil *= i;
  return hasil;
}

function fungsiIlmiah(nama, nilai) {
  if (nama === 'sqrt') {
    if (nilai < 0) throw new Error('Akar bilangan negatif tidak tersedia');
    return Math.sqrt(nilai);
  }
  if (nama === 'square') return nilai * nilai;
  if (nama === 'inverse') {
    if (nilai === 0) throw new Error('Tidak bisa dibagi nol');
    return 1 / nilai;
  }
  if (nama === 'log') {
    if (nilai <= 0) throw new Error('Logaritma hanya untuk bilangan positif');
    return Math.log10(nilai);
  }
  if (nama === 'ln') {
    if (nilai <= 0) throw new Error('Logaritma hanya untuk bilangan positif');
    return Math.log(nilai);
  }
  if (nama === 'sin') {
    const hasil = Math.sin(toRadians(nilai));
    return Math.abs(hasil) < 1e-15 ? 0 : hasil;
  }
  if (nama === 'cos') {
    const hasil = Math.cos(toRadians(nilai));
    return Math.abs(hasil) < 1e-15 ? 0 : hasil;
  }
  if (nama === 'tan') {
    const radian = toRadians(nilai);
    if (Math.abs(Math.cos(radian)) < 1e-12) throw new Error('Hasil tan tidak terdefinisi');
    const hasil = Math.tan(radian);
    return Math.abs(hasil) < 1e-15 ? 0 : hasil;
  }
  if (nama === 'fact') return factorial(nilai);
  if (nama === 'abs') return Math.abs(nilai);
  throw new Error('Fungsi tidak dikenali');
}

function formatHasil(nilai) {
  if (Object.is(nilai, -0)) return '0';
  if (Math.abs(nilai) > 0 && (Math.abs(nilai) < 1e-12 || Math.abs(nilai) >= 1e15)) {
    return nilai.toExponential(14).replace(/\.?0+e/, 'e');
  }
  return Number.parseFloat(nilai.toPrecision(15)).toString();
}

function catatRiwayat(operasi, hasil) {
  riwayat.unshift({ operasi, hasil });
  if (riwayat.length > 5) riwayat.pop();

  daftarRiwayat.innerHTML = '';
  riwayat.forEach((item) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="history-operation"></span><span class="history-result"></span>`;
    li.querySelector('.history-operation').textContent = formatTampilan(item.operasi);
    li.querySelector('.history-result').textContent = '= ' + item.hasil;
    daftarRiwayat.appendChild(li);
  });
}

function hitungHasil() {
  if (!ekspresi || selesaiDihitung) return;
  try {
    const operasi = ekspresi;
    const hasil = formatHasil(hitungEkspresi(operasi));
    expressionDisplay.textContent = formatTampilan(operasi) + ' =';
    ekspresi = hasil;
    selesaiDihitung = true;
    perbaruiLayar();
    catatRiwayat(operasi, hasil);
  } catch (error) {
    expressionDisplay.textContent = error.message;
    layar.value = 'Error';
    selesaiDihitung = false;
  }
}

function hitungIlmiah(tipe) {
  if (!ekspresi && ['pi', 'e'].includes(tipe)) {
    masukkanKonstanta(tipe);
    return;
  }
  if (!ekspresi && ['sin', 'cos', 'tan', 'sqrt', 'log', 'ln'].includes(tipe)) {
    ekspresi = `${tipe}(`;
  } else if (ekspresi) {
    if (tipe === 'percent') ekspresi = `(${ekspresi})/100`;
    else if (tipe === 'factorial') ekspresi = `fact(${ekspresi})`;
    else ekspresi = `${tipe}(${ekspresi})`;
  } else {
    return;
  }
  expressionDisplay.textContent = '';
  selesaiDihitung = false;
  perbaruiLayar();
}

function tampilkanMemori() {
  const memoryValue = document.getElementById('memory-value');
  if (memoryValue) {
    memoryValue.textContent = memori === null ? 'Kosong' : formatHasil(memori);
  }
}

document.querySelector('.calculator').addEventListener('click', (event) => {
  const tombol = event.target.closest('button');
  if (!tombol) return;
  if (tombol.dataset.value !== undefined) {
    masukkanNilai(tombol.dataset.value);
    return;
  }
  const aksi = tombol.dataset.action;
  if (aksi === 'clear') bersihkanLayar();
  if (aksi === 'clear-entry') bersihkanMasukan();
  if (aksi === 'delete') hapusSatu();
  if (aksi === 'equals') hitungHasil();
  if (aksi === 'sign') ubahTanda();
  if (aksi === 'paren-open') masukkanKurung('open');
  if (aksi === 'paren-close') masukkanKurung('close');
  if (aksi === 'power') masukkanNilai('^');
  if (aksi === 'pi' || aksi === 'e') masukkanKonstanta(aksi);
  if (['sin', 'cos', 'tan', 'sqrt', 'square', 'inverse', 'percent', 'log', 'ln', 'factorial'].includes(aksi)) {
    hitungIlmiah(aksi);
  }
  if (aksi === 'memory-clear') {
    memori = null;
    tampilkanMemori();
  }
  if (aksi === 'memory-store' && ekspresi) {
    try {
      memori = hitungEkspresi(ekspresi);
      tampilkanMemori();
    } catch (error) {
      expressionDisplay.textContent = error.message;
    }
  }
  if (aksi === 'memory-recall' && memori !== null) {
    expressionDisplay.textContent = '';
    selesaiDihitung = false;
    if (/[\d)]$/.test(ekspresi)) ekspresi += '*';
    ekspresi += formatHasil(memori);
    perbaruiLayar();
  }
  if (['memory-add', 'memory-subtract'].includes(aksi) && ekspresi) {
    try {
      const nilai = hitungEkspresi(ekspresi);
      memori = (memori ?? 0) + (aksi === 'memory-add' ? nilai : -nilai);
      tampilkanMemori();
    } catch (error) {
      expressionDisplay.textContent = error.message;
    }
  }
});

if (angleModeButton) {
  angleModeButton.addEventListener('click', () => {
    angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
    angleModeButton.textContent = angleMode;
  });
}

document.querySelectorAll('.tab-button').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab-button').forEach((item) => item.classList.remove('active'));
    tab.classList.add('active');
    const showMemory = tab.dataset.tab === 'memory';
    document.getElementById('history-panel').hidden = showMemory;
    document.getElementById('memory-panel').hidden = !showMemory;
  });
});

const clearMemoryButton = document.getElementById('clear-memory-panel');
if (clearMemoryButton) {
  clearMemoryButton.addEventListener('click', () => {
    memori = null;
    tampilkanMemori();
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === '(' || event.key === ')') {
    event.preventDefault();
    masukkanKurung(event.key === '(' ? 'open' : 'close');
  } else if (/^[0-9.+*/^-]$/.test(event.key)) {
    event.preventDefault();
    masukkanNilai(event.key);
  } else if (event.key === 'Enter' || event.key === '=') {
    event.preventDefault();
    hitungHasil();
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    hapusSatu();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    bersihkanLayar();
  }
});

perbaruiLayar();
