import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import SamplingFoldExplorer from "./components/SamplingFoldExplorer";

const theme = createTheme({
  palette: {
    mode: "light",
  },
});

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "start center",
          padding: "24px",
          background:
            "linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)",
        }}
      >
        <SamplingFoldExplorer />
      </main>
    </ThemeProvider>
  );
}