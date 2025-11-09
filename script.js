// ----------------
// Globals & state
// ----------------
let rodaPutar = null;
let isSpinning = false;
let currentRotation = 0; // Menyimpan rotasi terakhir
const palette = [
	"#3B82F6",
	"#8B5CF6",
	"#10B981",
	"#EC4899",
	"#F59E0B",
];

const winners = [];
const undoneStack = [];

const $ = (id) => document.getElementById(id);

// ----------------
// LocalStorage 8 Jam
// ----------------
const EXPIRY_MS = 8 * 60 * 60 * 1000; // 8 jam

function setStore(key, value) {
	try {
		const item = {
			data: value,
			expiry: Date.now() + EXPIRY_MS,
		};
		localStorage.setItem(key, JSON.stringify(item));
	} catch (e) {
		console.error("Gagal menyimpan ke localStorage:", e);
	}
}

function getStore(key) {
	try {
		const itemStr = localStorage.getItem(key);
		if (!itemStr) {
			return null;
		}
		const item = JSON.parse(itemStr);
		const now = Date.now();
		if (now > item.expiry) {
			localStorage.removeItem(key);
			return null;
		}
		return item.data;
	} catch (e) {
		console.error("Gagal membaca dari localStorage:", e);
		return null;
	}
}

// ----------------
// Canvas helpers
// ----------------
function resizeCanvasToDisplaySize(canvas) {
	const rect = canvas.getBoundingClientRect();
	const dpr = window.devicePixelRatio || 1;
	const width = Math.round(rect.width * dpr);
	const height = Math.round(rect.height * dpr);
	if (canvas.width !== width || canvas.height !== height) {
		canvas.width = width;
		canvas.height = height;
		return true;
	}
	return false;
}

function drawCanvasTriangleIfNeeded() {
	const canvas = $("canvasRoda");
	if (!canvas) return;
	const ctx = canvas.getContext("2d");
	const bandW = Math.max(60, Math.floor(canvas.width * 0.12));
	ctx.clearRect(canvas.width - bandW, 0, bandW, canvas.height);
}

// ----------------
// Winners UI
// ----------------
function renderWinners() {
	const list = $("winnersList");
	list.innerHTML = "";
	if (winners.length === 0) {
		$("winnersEmpty").style.display = "block";
	} else {
		$("winnersEmpty").style.display = "none";
	}
	winners
		.slice()
		.reverse()
		.forEach((w, idxRev) => {
			const originalIdx = winners.length - 1 - idxRev;
			const li = document.createElement("li");
			li.className =
				"flex items-center justify-between gap-2 bg-[#111] p-2 rounded";
			const t = document.createElement("div");
			t.className = "text-[var(--text-main)] text-sm";
			t.textContent = w.text + " ";
			const when = document.createElement("div");
			when.className = "text-xs text-[var(--text-secondary)]";
			when.textContent = new Date(w.time).toLocaleTimeString();
			t.appendChild(when);

			const actions = document.createElement("div");
			actions.className = "flex gap-2";
			const del = document.createElement("button");
			del.className =
				"px-2 py-1 rounded bg-red-700 hover:bg-red-600 text-xs";
			del.textContent = "Hapus";
			del.addEventListener("click", () => deleteWinner(originalIdx));
			actions.appendChild(del);

			li.appendChild(t);
			li.appendChild(actions);
			list.appendChild(li);
		});
}

function addWinner(text) {
	winners.push({ text, time: Date.now() });
	undoneStack.length = 0;
	setStore("winners", winners);
	setStore("undoneStack", undoneStack);

	const currentOptions = $("textOptions")
		.value.split("\n")
		.map((s) => s.trim())
		.filter(Boolean);
	const nextOptions = currentOptions.filter((o) => o !== text);
	$("textOptions").value = nextOptions.join("\n");
	setStore("textOptions", $("textOptions").value);

	renderWinners();

	if (nextOptions.length >= 2) {
		buatRoda(nextOptions);
	} else {
		buatRoda([]);
		$("updateNote").textContent = "Semua opsi telah menang!";
		$("updateWheelButton").classList.add("animate-pulse");
	}
}

function deleteWinner(index) {
	if (index < 0 || index >= winners.length) return;
	const removed = winners.splice(index, 1)[0];
	undoneStack.push(removed);

	const currentOptions = $("textOptions")
		.value.split("\n")
		.map((s) => s.trim())
		.filter(Boolean);
	currentOptions.push(removed.text);
	$("textOptions").value = currentOptions.join("\n");
	buatRoda(currentOptions);

	setStore("winners", winners);
	setStore("undoneStack", undoneStack);
	setStore("textOptions", $("textOptions").value);
	renderWinners();
}

function undoLast() {
	if (winners.length === 0) return;
	const last = winners.pop();
	undoneStack.push(last);

	const currentOptions = $("textOptions")
		.value.split("\n")
		.map((s) => s.trim())
		.filter(Boolean);
	currentOptions.push(last.text);
	$("textOptions").value = currentOptions.join("\n");
	buatRoda(currentOptions);

	setStore("winners", winners);
	setStore("undoneStack", undoneStack);
	setStore("textOptions", $("textOptions").value);
	renderWinners();
}

function redoLast() {
	if (undoneStack.length === 0) return;
	const it = undoneStack.pop();
	winners.push(it);

	const currentOptions = $("textOptions")
		.value.split("\n")
		.map((s) => s.trim())
		.filter(Boolean);
	const nextOptions = currentOptions.filter((o) => o !== it.text);
	$("textOptions").value = nextOptions.join("\n");
	buatRoda(nextOptions);

	setStore("winners", winners);
	setStore("undoneStack", undoneStack);
	setStore("textOptions", $("textOptions").value);
	renderWinners();
}

function resetAll() {
	const currentOptions = $("textOptions")
		.value.split("\n")
		.map((s) => s.trim())
		.filter(Boolean);

	const winnerNames = winners.map((w) => w.text);
	const allOptions = [...currentOptions, ...winnerNames];

	winners.length = 0;
	undoneStack.length = 0;
	currentRotation = 0; // Reset rotasi wheel

	$("textOptions").value = allOptions.join("\n");
	renderWinners();
	buatRoda(allOptions);

	setStore("winners", winners);
	setStore("undoneStack", undoneStack);
	setStore("textOptions", $("textOptions").value);
}

// ----------------
// Wheel create / fallback
// ----------------
function manualDrawWheel(canvas, optionsArray, rotation = 0) {
	resizeCanvasToDisplaySize(canvas);
	const ctx = canvas.getContext("2d");
	ctx.clearRect(0, 0, canvas.width, canvas.height);

	const cx = canvas.width / 2;
	const cy = canvas.height / 2;
	const radius = Math.min(cx, cy) - 8;

	if (!optionsArray || optionsArray.length === 0) {
		ctx.beginPath();
		ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
		ctx.fillStyle = "#333";
		ctx.fill();
		ctx.textAlign = "center";
		ctx.fillStyle = "#888";
		ctx.font = "bold 20px Arial";
		ctx.fillText("Tidak ada opsi", cx, cy);

		drawArrow(ctx, canvas.width, canvas.height);
		return;
	}

	const segCount = optionsArray.length;
	const segAngle = (2 * Math.PI) / segCount;
	const globalRotationRad = (rotation * Math.PI) / 180;

	ctx.save();
	ctx.translate(cx, cy);
	ctx.rotate(globalRotationRad);

	for (let i = 0; i < segCount; i++) {
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.arc(0, 0, radius, i * segAngle, (i + 1) * segAngle);
		ctx.closePath();
		ctx.fillStyle = palette[i % palette.length];
		ctx.fill();

		ctx.save();

		// --- PERBAIKAN: Logika Fallback untuk Teks HORIZONTAL di UJUNG ---
		const currentAngle = (i + 0.5) * segAngle;
		// PERBAIKAN: Posisi teks di 90% (lebih ke ujung)
		const textRadius = radius * 0.9 - 10; 
		
		const x = textRadius * Math.cos(currentAngle);
		const y = textRadius * Math.sin(currentAngle);
		
		ctx.rotate(-globalRotationRad); 
		
		ctx.fillStyle = "#fff";
		// PERBAIKAN: Font lebih besar
		const fontSize = optionsArray.length > 40 ? 12 : 14; 
		ctx.font = `bold ${fontSize}px Arial`;
		const text = optionsArray[i];
		const maxWidth = radius / 2;
		
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(text, x, y, maxWidth); 
		// --- AKHIR PERBAIKAN FALLBACK ---
		
		ctx.restore();
	}
	ctx.restore();

	drawArrow(ctx, canvas.width, canvas.height);
}

function drawArrow(ctx, canvasWidth, canvasHeight) {
	ctx.save();

	const triW = Math.max(12, Math.floor(canvasHeight * 0.03));
	const triH = triW;
	const arrowX = canvasWidth - 14;
	const arrowY = canvasHeight / 2;

	ctx.beginPath();
	ctx.moveTo(arrowX, arrowY);
	ctx.lineTo(arrowX + triW, arrowY - triH);
	ctx.lineTo(arrowX + triW, arrowY + triH);
	ctx.closePath();

	ctx.fillStyle = "#FFFFFF";
	ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
	ctx.shadowBlur = 5;
	ctx.fill();

	ctx.restore();
}

function createFallbackWheelObject(canvas, optionsArray) {
	const segCount = optionsArray.length;
	return {
		segments: optionsArray,
		startSpin: function () {
			if (isSpinning) return;
			if (optionsArray.length < 2) return;

			isSpinning = true;
			$("spinButton").classList.add("disabled-opacity");
			$("updateWheelButton").classList.add("disabled-opacity");

			const duration = 5 + Math.random() * 3;
			const spins = 8 + Math.floor(Math.random() * 4);
			const extra = Math.random() * 360;
			const totalDeg = spins * 360 + extra;

			TweenMax.to({ rot: currentRotation }, duration, {
				rot: totalDeg,
				ease: Power4.easeOut,
				onUpdate: function () {
					currentRotation = this.target.rot;
					manualDrawWheel(
						canvas,
						optionsArray,
						currentRotation,
					);
				},
				onComplete: function () {
					const final = ((totalDeg % 360) + 360) % 360;
					const anglePer = 360 / segCount;

					const pointerAngle = (360 - (final % 360)) % 360;
					let idx = Math.floor(pointerAngle / anglePer);

					const winnerText = optionsArray[idx] || "(Acak)";

					addWinner(winnerText);
					tampilkanHasil({ text: winnerText });
					isSpinning = false;
					$("spinButton").classList.remove("disabled-opacity");
					$("updateWheelButton").classList.remove(
						"disabled-opacity",
					);
				},
			});
		},
		stopAnimation: function () {},
	};
}

function buatRoda(optionsArray) {
	if (rodaPutar && typeof rodaPutar.stopAnimation === "function") {
		try {
			rodaPutar.stopAnimation(false);
		} catch (e) {}
	}
	rodaPutar = null;

	const canvas = $("canvasRoda");
	resizeCanvasToDisplaySize(canvas);

	const canvasMinSize = Math.min(canvas.width, canvas.height);
	const newOuterRadius = (canvasMinSize / 2) - 8;
	// PERBAIKAN: Font lebih besar
	const textFontSize = optionsArray.length > 40 ? 12 : 14; 

	const segments = optionsArray.map((t, i) => ({
		fillStyle: palette[i % palette.length],
		text: t,
	}));

	try {
		if (typeof Winwheel === "undefined" || !window.__winwheelLoaded) {
			throw new Error("Winwheel not found or not loaded");
		}

		rodaPutar = new Winwheel({
			canvasId: "canvasRoda",
			outerRadius: newOuterRadius,
			// textRadius: ... // Dihapus agar textAlignment: 'outer' bekerja
			numSegments: segments.length,
			segments: segments,
			rotationAngle: currentRotation, 
			// --- PERBAIKAN: Orientasi dan Posisi Teks ---
			textOrientation: "horizontal", // Teks selalu tegak lurus
			textAlignment: "outer",    // Posisi teks di ujung segmen
			textMargin: 10,              // Jarak 10px dari tepi luar
			// ---
			textFontFamily: "Inter",
			textFontSize: textFontSize, // Menggunakan font yg lebih besar
			textFillStyle: "#ffffff",
			pointerAngle: 0,
			animation: {
				type: "spinToStop",
				duration: 5,
				spins: 8,
				callbackFinished: (indicatedSegment) => {
					currentRotation = rodaPutar.rotationAngle;
					addWinner(indicatedSegment.text);
					tampilkanHasil(indicatedSegment);
					isSpinning = false;
					$("spinButton").classList.remove("disabled-opacity");
					$("updateWheelButton").classList.remove(
						"disabled-opacity",
					);
				},
				callbackAfter: () => {
					if (!rodaPutar) return;
					const ctx = rodaPutar.ctx;
					drawArrow(ctx, ctx.canvas.width, ctx.canvas.height);
				},
			},
		});

		rodaPutar.startSpin = function () {
			if (isSpinning) return;
			if (optionsArray.length < 2) return;

			isSpinning = true;
			$("spinButton").classList.add("disabled-opacity");
			$("updateWheelButton").classList.add("disabled-opacity");

			rodaPutar.animation.duration = 5 + Math.random() * 3;
			rodaPutar.animation.spins = 8 + Math.floor(Math.random() * 4);

			rodaPutar.startAnimation();
		};

		rodaPutar.draw();
		drawArrow(rodaPutar.ctx, canvas.width, canvas.height);

		console.log("Using Winwheel.js renderer.");
	} catch (err) {
		manualDrawWheel(canvas, optionsArray, currentRotation);
		canvas.style.transform = "rotate(0deg)";
		rodaPutar = createFallbackWheelObject(canvas, optionsArray);
		console.log(
			"Using fallback renderer (Winwheel load failed or error).",
			err.message,
		);
	}

	$("updateWheelButton").classList.remove("animate-pulse");

	if (optionsArray.length < 2) {
		$("spinButton").classList.add("disabled-opacity");
		$("spinNote").textContent = "Butuh min 2 opsi untuk memutar.";
	} else {
		$("spinButton").classList.remove("disabled-opacity");
		$("spinNote").textContent =
			"Tekan untuk memutar. Tombol akan dinonaktifkan saat berputar.";
	}
}

// ----------------
// Modal & result
// ----------------
function tampilkanHasil(indicatedSegment) {
	const winner =
		indicatedSegment && indicatedSegment.text ? indicatedSegment.text : "—";
	$("winnerName").textContent = winner;
	const modal = $("resultModal");
	modal.classList.remove("hidden");
	modal.style.display = "flex";
}

// ----------------
// Events wiring
// ----------------
window.addEventListener("load", async () => {
	if (window.WinwheelLoader) {
		try {
			await window.WinwheelLoader;
		} catch (e) {}
	}

	initRoda();

	// Tabs
	const tabText = $("tabText"),
		tabGen = $("tabGen"),
		tabContentText = $("tabContentText"),
		tabContentGen = $("tabContentGen");
	function activateTab(which) {
		if (which === "text") {
			tabText.setAttribute("aria-selected", "true");
			tabGen.setAttribute("aria-selected", "false");
			tabText.classList.remove("text-[var(--text-secondary)]");
			tabText.classList.add("bg-[rgba(255,255,255,0.02)]");
			tabGen.classList.remove("bg-[rgba(255,255,255,0.02)]");
			tabGen.classList.add("text-[var(--text-secondary)]");
			tabContentText.classList.remove("hidden");
			tabContentGen.classList.add("hidden");
		} else {
			tabGen.setAttribute("aria-selected", "true");
			tabText.setAttribute("aria-selected", "false");
			tabGen.classList.remove("text-[var(--text-secondary)]");
			tabGen.classList.add("bg-[rgba(255,255,255,0.02)]");
			tabText.classList.remove("bg-[rgba(255,255,255,0.02)]");
			tabText.classList.add("text-[var(--text-secondary)]");
			tabContentGen.classList.remove("hidden");
			tabContentText.classList.add("hidden");
		}
	}
	tabText.addEventListener("click", () => activateTab("text"));
	tabGen.addEventListener("click", () => activateTab("gen"));

	// Generate numbers
	$("generateNumbersButton").addEventListener("click", () => {
		const min = parseInt($("minAngka").value, 10);
		const max = parseInt($("maxAngka").value, 10);
		const err = $("genError");
		err.classList.add("hidden");
		if (Number.isNaN(min) || Number.isNaN(max)) {
			err.textContent = "Masukkan angka yang valid.";
			err.classList.remove("hidden");
			return;
		}
		if (min >= max) {
			err.textContent = "Nilai Min harus lebih kecil dari Max.";
			err.classList.remove("hidden");
			return;
		}
		const arr = [];
		for (let i = min; i <= max; i++) arr.push(String(i));
		$("textOptions").value = arr.join("\n");
		setStore("textOptions", $("textOptions").value);
		activateTab("text");
	});

	// Update wheel
	const updateBtn = $("updateWheelButton");
	if (updateBtn) {
		updateBtn.onclick = null;
		updateBtn.addEventListener("click", () => {
			const raw = $("textOptions")
				.value.split("\n")
				.map((s) => s.trim())
				.filter(Boolean);

			setStore("textOptions", $("textOptions").value);

			if (raw.length < 2) {
				$("updateNote").textContent = "Butuh minimal 2 opsi.";
				$("updateWheelButton").classList.add("animate-pulse");
				buatRoda(raw);
				return;
			}
			$("updateNote").textContent = "Minimal 2 opsi untuk membuat roda.";
			$("updateWheelButton").classList.remove("animate-pulse");
			buatRoda(raw);
		});
	}

	// Spin button
	const spinBtn = $("spinButton");
	if (spinBtn) {
		spinBtn.onclick = null;
		spinBtn.addEventListener("click", () => {
			if (isSpinning) return;
			if (!rodaPutar) return;
			if (typeof rodaPutar.startSpin === "function") {
				rodaPutar.startSpin();
			} else {
				console.warn("No rodaPutar.startSpin available!");
			}
		});
	}

	// Modal close
	$("closeModalBtn").addEventListener("click", () => {
		$("resultModal").classList.add("hidden");
		$("resultModal").style.display = "none";
	});
	$("closeModalBtn2").addEventListener("click", () => {
		$("resultModal").classList.add("hidden");
		$("resultModal").style.display = "none";
	});

	// Winners undo/redo/reset
	$("undoBtn").addEventListener("click", () => undoLast());
	$("redoBtn").addEventListener("click", () => redoLast());
	$("resetBtn").addEventListener("click", () => resetAll());

	// resize handler
	function maybeShowTicker() {}
	window.addEventListener("resize", () => {
		maybeShowTicker();
		const canvas = $("canvasRoda");
		if (canvas) {
			resizeCanvasToDisplaySize(canvas);

            if (rodaPutar && typeof rodaPutar.draw === "function" && window.__winwheelLoaded) {
                const resizedCanvasMinSize = Math.min(canvas.width, canvas.height);
                const newOuterRadius = (resizedCanvasMinSize / 2) - 8;
                const newTextFontSize = (rodaPutar.segments.length - 1) > 40 ? 12 : 14;
                
                rodaPutar.outerRadius = newOuterRadius;
                rodaPutar.textFontSize = newTextFontSize;
                rodaPutar.textMargin = 10;
                
                rodaPutar.draw();
                drawArrow(rodaPutar.ctx, canvas.width, canvas.height);
            } else {
                const raw = $("textOptions")
                    .value.split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean);
                manualDrawWheel(canvas, raw, currentRotation);
            }
		}
	});
	maybeShowTicker();
});

function initRoda() {
	const storedWinners = getStore("winners");
	const storedUndone = getStore("undoneStack");
	const storedOptions = getStore("textOptions");

	if (storedWinners) {
		winners.push(...storedWinners);
	}
	if (storedUndone) {
		undoneStack.push(...storedUndone);
	}

	let optionsToLoad;
	if (storedOptions) {
		$("textOptions").value = storedOptions;
		optionsToLoad = storedOptions
			.split("\n")
			.map((s) => s.trim())
			.filter(Boolean);
	}

	if (!optionsToLoad || optionsToLoad.length === 0) {
		optionsToLoad = ["Coba 1", "Coba 2", "Coba 3"];
		$("textOptions").value = optionsToLoad.join("\n");
		setStore("textOptions", $("textOptions").value);
		setStore("winners", []);
		setStore("undoneStack", []);
	}

	setTimeout(() => {
		buatRoda(optionsToLoad);
		renderWinners();
	}, 1);
} 