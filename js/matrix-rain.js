/*
 * Matrix rain behind the page, the same as the Nightfall OS login screen:
 * columns of half-width katakana and hex digits fall down the screen, the
 * leading character bright and the trail fading out. Colours come from the
 * page's theme (--blue trail, --text heads), so it follows light/dark mode.
 * Decoration only: pauses while the tab is hidden, and draws one still frame
 * when the viewer prefers reduced motion.
 *
 * @example
 * new MatrixRain(document.getElementById("matrix-rain"));
 */
var MatrixRain;

(function () {
	var GLYPHS = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEF";
	var CELL = 18; // px per character, both ways
	var FRAME_MS = 1000 / 30;

	function prefersReducedMotion() {
		return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
	}

	function randomGlyph() {
		return GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
	}

	/**
	 * @constructor
	 * @param {HTMLCanvasElement} elCanvas fixed, full-viewport canvas
	 */
	MatrixRain = function (elCanvas) {
		var self = this;

		this._canvas = elCanvas;
		this._ctx = elCanvas.getContext("2d");
		this._drops = [];
		this._chars = [];
		this._timer = 0;
		this._last = 0;
		this._still = prefersReducedMotion();

		if (!this._ctx) return;

		this._readColours();
		this._resize();
		this._draw();

		window.addEventListener("resize", function () {
			self._resize();
			self._draw();
		});

		// The sun/moon switch changes attributes on <html>; the device setting changes the media query
		function recolour() {
			self._readColours();
			if (self._still) self._draw();
		}
		if (window.MutationObserver) {
			new MutationObserver(recolour).observe(document.documentElement, { attributes : true, attributeFilter : ["data-theme", "data-mode", "class"] });
		}
		if (window.matchMedia) {
			var mqDark = window.matchMedia("(prefers-color-scheme: dark)");
			if (mqDark.addEventListener) mqDark.addEventListener("change", recolour);
		}

		document.addEventListener("visibilitychange", function () {
			if (document.hidden) self._stop();
			else self._start();
		});

		this._start();
	};

	MatrixRain.prototype._readColours = function () {
		var oStyle = getComputedStyle(document.documentElement);
		this._trail = oStyle.getPropertyValue("--blue").trim() || "#81a1c1";
		this._head = oStyle.getPropertyValue("--text").trim() || this._trail;
	};

	MatrixRain.prototype._newDrop = function (bScatter) {
		return {
			// Start above the top, or anywhere on screen for the first frame
			y : bScatter ? Math.random() * (this._rows + 20) - 20 : -Math.random() * 20,
			speed : 0.25 + Math.random() * 0.45,
			length : 8 + Math.floor(Math.random() * 18)
		};
	};

	MatrixRain.prototype._resize = function () {
		var nRatio = Math.min(window.devicePixelRatio || 1, 2);
		var nWidth = window.innerWidth;
		var nHeight = window.innerHeight;
		var nColumns = Math.ceil(nWidth / CELL);
		var ctx = this._ctx;
		var i;

		this._canvas.width = Math.round(nWidth * nRatio);
		this._canvas.height = Math.round(nHeight * nRatio);
		ctx.setTransform(nRatio, 0, 0, nRatio, 0, 0);
		ctx.font = (CELL - 4) + "px ui-monospace, \"SFMono-Regular\", Menlo, Consolas, monospace";
		ctx.textAlign = "center";
		ctx.textBaseline = "top";
		this._width = nWidth;
		this._height = nHeight;
		this._rows = Math.ceil(nHeight / CELL);

		this._drops = [];
		this._chars = [];
		for (i = 0; i < nColumns; i++) {
			this._drops.push(this._newDrop(true));
			var aColumn = [];
			for (var r = 0; r < this._rows; r++) aColumn.push(randomGlyph());
			this._chars.push(aColumn);
		}
	};

	MatrixRain.prototype._start = function () {
		var self = this;
		if (this._timer || this._still) return;

		function frame(nNow) {
			self._timer = requestAnimationFrame(frame);
			if (nNow - self._last < FRAME_MS) return;
			self._last = nNow;
			self._step();
			self._draw();
		}

		this._timer = requestAnimationFrame(frame);
	};

	MatrixRain.prototype._stop = function () {
		cancelAnimationFrame(this._timer);
		this._timer = 0;
	};

	MatrixRain.prototype._draw = function () {
		var ctx = this._ctx;
		var nRows = this._rows;
		var aChars = this._chars;
		var sHead = this._head;
		var sTrail = this._trail;

		ctx.clearRect(0, 0, this._width, this._height);

		this._drops.forEach(function (oDrop, nColumn) {
			var nTop = Math.floor(oDrop.y);
			var nX = nColumn * CELL + CELL / 2;

			for (var i = 0; i < oDrop.length; i++) {
				var nRow = nTop - i;
				if (nRow < 0 || nRow >= nRows) continue;
				ctx.fillStyle = i === 0 ? sHead : sTrail;
				ctx.globalAlpha = i === 0 ? 0.9 : 0.7 * (1 - i / oDrop.length);
				ctx.fillText(aChars[nColumn][nRow], nX, nRow * CELL);
			}
		});
		ctx.globalAlpha = 1;
	};

	MatrixRain.prototype._step = function () {
		var self = this;
		var nRows = this._rows;

		this._drops.forEach(function (oDrop, nColumn) {
			oDrop.y += oDrop.speed;
			if (oDrop.y - oDrop.length > nRows) self._drops[nColumn] = self._newDrop(false);
			// A few characters change as they fall
			if (Math.random() < 0.08) {
				self._chars[nColumn][Math.floor(Math.random() * nRows)] = randomGlyph();
			}
		});
	};
})();
