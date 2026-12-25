import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Paper,
  Slider,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useTheme,
} from "@mui/material";

type BandKey = "A" | "B";

interface Band {
  label: string;
  lo: number;
  hi: number;
}

interface Piece {
  a: number;
  b: number;
  zone: number;
  odd: boolean;
  xa: number;
  xb: number;
}

const BANDS: Record<BandKey, Band> = {
  A: { label: "Signal 100 to 125 MHz", lo: 100, hi: 125 },
  B: { label: "Signal 87.5 to 112.5 MHz", lo: 87.5, hi: 112.5 },
};

const F_MAX = 260;
const EPS = 1e-6;
const X0 = 40;
const W = 600;

const fmt = (v: number): string => String(Math.round(v * 100) / 100);

function analyse(lo: number, hi: number, fs: number) {
  const h = fs / 2;

  const cuts: number[] = [];
  for (let m = 1; m * h <= F_MAX; m++) {
    const c = m * h;
    if (c > lo + EPS && c < hi - EPS) cuts.push(c);
  }

  const pts = [lo, ...cuts, hi];
  const pieces: Piece[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const zone = Math.floor((a + b) / 2 / h) + 1;
    const odd = zone % 2 === 1;
    const map = (f: number) => (odd ? f - (zone - 1) * h : zone * h - f);
    pieces.push({ a, b, zone, odd, xa: map(a), xb: map(b) });
  }

  const overlaps: Array<[number, number]> = [];
  for (let p = 0; p < pieces.length; p++) {
    for (let q = p + 1; q < pieces.length; q++) {
      const lp = Math.min(pieces[p].xa, pieces[p].xb);
      const rp = Math.max(pieces[p].xa, pieces[p].xb);
      const lq = Math.min(pieces[q].xa, pieces[q].xb);
      const rq = Math.max(pieces[q].xa, pieces[q].xb);
      const l = Math.max(lp, lq);
      const r = Math.min(rp, rq);
      if (r - l > 0.05) overlaps.push([l, r]);
    }
  }

  return { h, cuts, pieces, overlaps };
}

export default function SamplingFoldExplorer() {
  const theme = useTheme();
  const [bandKey, setBandKey] = useState<BandKey>("A");
  const [fs, setFs] = useState<number>(90);

  const { lo, hi } = BANDS[bandKey];
  const { h, cuts, pieces, overlaps } = useMemo(
    () => analyse(lo, hi, fs),
    [lo, hi, fs]
  );

  const oddColor = theme.palette.success.main;
  const evenColor = theme.palette.warning.main;
  const alertColor = theme.palette.error.main;

  const label = {
    fill: theme.palette.text.secondary,
    fontSize: 12,
    fontFamily: theme.typography.fontFamily,
  };

  const px = (f: number) => X0 + (f * W) / F_MAX;
  const bx = (f: number) => X0 + (f * W) / h;
  const ht = (f: number) => 12 + (32 * (f - lo)) / (hi - lo);

  const zones = Array.from({ length: Math.ceil(F_MAX / h) }, (_, i) => i + 1);
  const foldLines: number[] = [];
  for (let k = 1; k * h < F_MAX; k++) foldLines.push(k * h);

  const aliasing = cuts.length > 0;

  return (
    <Paper variant="outlined" sx={{ p: 2, maxWidth: 760, mx: "auto" }}>
      <Stack spacing={2}>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={bandKey}
          onChange={(_, v: BandKey | null) => v && setBandKey(v)}
        >
          {(Object.keys(BANDS) as BandKey[]).map((k) => (
            <ToggleButton key={k} value={k}>
              {BANDS[k].label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>

        <Stack direction="row" spacing={2} alignItems="center">
          <Typography variant="body2" color="text.secondary">
            Fs
          </Typography>
          <Slider
            min={40}
            max={140}
            step={1}
            value={fs}
            onChange={(_, v) => setFs(v as number)}
            valueLabelDisplay="auto"
            aria-label="Sampling frequency in MHz"
          />
          <Typography sx={{ minWidth: 72, fontWeight: 500 }}>{fs} MHz</Typography>
        </Stack>

        <Stack direction="row" spacing={1}>
          <Button size="small" variant="outlined" onClick={() => setFs(90)}>
            Fs = 90
          </Button>
          <Button size="small" variant="outlined" onClick={() => setFs(50)}>
            Fs = 50
          </Button>
        </Stack>

        <Box
          component="svg"
          viewBox="0 0 680 400"
          role="img"
          aria-label="Folding of the frequency axis by sampling"
          sx={{ width: "100%", height: "auto" }}
        >
          <text x={40} y={22} {...label}>
            Original spectrum, cut into zones of width Fs/2 (zone number on top)
          </text>

          {zones.map((n) => {
            const a = (n - 1) * h;
            const b = Math.min(n * h, F_MAX);
            return (
              <g key={n}>
                {n % 2 === 0 && (
                  <rect
                    x={px(a)}
                    y={54}
                    width={px(b) - px(a)}
                    height={86}
                    fill={theme.palette.action.hover}
                  />
                )}
                <text x={(px(a) + px(b)) / 2} y={48} textAnchor="middle" {...label}>
                  {n}
                </text>
              </g>
            );
          })}

          <line
            x1={X0}
            y1={140}
            x2={X0 + W}
            y2={140}
            stroke={theme.palette.text.secondary}
          />
          <text x={X0 + W} y={172} textAnchor="end" {...label}>
            MHz
          </text>

          {foldLines.map((f) => {
            const inside = cuts.includes(f);
            return (
              <g key={f}>
                <line
                  x1={px(f)}
                  y1={54}
                  x2={px(f)}
                  y2={146}
                  stroke={inside ? alertColor : theme.palette.text.disabled}
                  strokeWidth={inside ? 2 : 1}
                  strokeDasharray={inside ? undefined : "4 3"}
                />
                <text
                  x={px(f)}
                  y={160}
                  textAnchor="middle"
                  {...label}
                  fill={inside ? alertColor : label.fill}
                >
                  {fmt(f)}
                </text>
              </g>
            );
          })}

          {pieces.map((pc) => (
            <polygon
              key={`top-${pc.a}`}
              points={`${px(pc.a)},140 ${px(pc.b)},140 ${px(pc.b)},${140 - ht(pc.b)} ${px(pc.a)},${140 - ht(pc.a)}`}
              fill={pc.odd ? oddColor : evenColor}
              fillOpacity={0.7}
            />
          ))}

          <text x={40} y={214} {...label}>
            After sampling: where each piece lands between 0 and Fs/2 (tall end = top of
            original band)
          </text>

          <line
            x1={X0}
            y1={320}
            x2={X0 + W}
            y2={320}
            stroke={theme.palette.text.secondary}
          />

          {overlaps.map(([l, r]) => (
            <rect
              key={`ov-${l}-${r}`}
              x={bx(l)}
              y={262}
              width={bx(r) - bx(l)}
              height={58}
              fill={alertColor}
              fillOpacity={0.18}
              stroke={alertColor}
              strokeDasharray="4 3"
            />
          ))}

          {pieces.map((pc, idx) => (
            <g key={`bot-${pc.a}`}>
              <polygon
                points={`${bx(pc.xa)},320 ${bx(pc.xb)},320 ${bx(pc.xb)},${320 - ht(pc.b)} ${bx(pc.xa)},${320 - ht(pc.a)}`}
                fill={pc.odd ? oddColor : evenColor}
                fillOpacity={0.7}
              />
              <text
                x={(bx(pc.xa) + bx(pc.xb)) / 2}
                y={254 - idx * 14}
                textAnchor="middle"
                {...label}
              >
                zone {pc.zone}
              </text>
            </g>
          ))}

          <text x={X0} y={340} textAnchor="middle" {...label}>
            0
          </text>
          <text x={X0 + W} y={340} textAnchor="end" {...label}>
            Fs/2 = {fmt(h)}
          </text>

          <rect x={40} y={372} width={14} height={14} rx={3} fill={oddColor} fillOpacity={0.7} />
          <text x={62} y={383} {...label}>
            odd zone: just slides down
          </text>
          <rect x={300} y={372} width={14} height={14} rx={3} fill={evenColor} fillOpacity={0.7} />
          <text x={322} y={383} {...label}>
            even zone: slides down and flips
          </text>
        </Box>

        <Alert severity={aliasing ? "error" : "success"} variant="outlined">
          {aliasing
            ? `Aliasing. ${cuts.length > 1 ? "Fold lines at" : "The fold line at"} ${cuts
                .map(fmt)
                .join(" and ")} MHz ${
                cuts.length > 1 ? "cut" : "cuts"
              } through the band, so pieces from different zones land on top of each other (red area).`
            : `Safe. No fold line cuts the band, so it sits entirely in zone ${pieces[0].zone} and ${
                pieces[0].odd
                  ? "just slides down."
                  : "comes out flipped, which is still recoverable."
              }`}
        </Alert>
      </Stack>
    </Paper>
  );
}