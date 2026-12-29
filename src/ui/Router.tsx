import { useCallback, useState } from "react";
import {
  createHashRouter,
  Link,
  NavLink,
  Outlet,
  RouterProvider,
  useLocation,
  useMatch,
} from "react-router";
import App from "./App";
import exportPdfIcon from "./assets/export-pdf.svg";
import { resizeChartsForPrint } from "./components/CrosshairChart/print";
import { Icon } from "./components/Icon";
import { Modal } from "./components/Modal";
import { PlateFileSelection } from "./components/PlateFiles";
import ELISACalculations from "./Screens/ELISA/Calculations";
import MTTCalculations from "./Screens/MTT/Calculations";
import ProteinAssayCalculations from "./Screens/ProteinAssay/Calculations";
import ProteinAssayFileSelection from "./Screens/ProteinAssay/FileSelection";
import { styles, type TabColor } from "./Layout.styles";
import { pdfErrorMessage } from "./pdfError";

const EXPERIMENTS: { path: string; label: string; color: TabColor }[] = [
  { path: "/ELISA", label: "ELISA 96", color: "blue" },
  { path: "/ProteinAssay", label: "Colorimétricos", color: "red" },
  { path: "/MTT", label: "MTT", color: "green" },
];

const tabClass = (color: TabColor, isActive: boolean) =>
  `${isActive ? styles.activeTab : styles.tab} ${styles.tabColors[color]}`;

function ExperimentTab({
  path,
  label,
  color,
}: {
  path: string;
  label: string;
  color: TabColor;
}) {
  const isActive = useMatch(`${path}/*`) !== null;

  return (
    <Link
      to={`${path}/files`}
      className={tabClass(color, isActive)}
      aria-current={isActive ? "page" : undefined}
    >
      {label}
    </Link>
  );
}

function ExportPDFButton() {
  const [exporting, setExporting] = useState(false);
  /** Why the last export failed; null when there is nothing to tell */
  const [error, setError] = useState<string | null>(null);
  const closeError = useCallback(() => setError(null), []);
  const isCalculations = useMatch("/:experiment/calculations") !== null;
  const electron = window.electron;
  if (!electron || !isCalculations) return null;

  const exportToPDF = async () => {
    setExporting(true);
    try {
      if (!(await electron.choosePDFPath())) return;
      // Charts are drawn at the window's size, too wide and flat for the page
      const restoreCharts = await resizeChartsForPrint();
      try {
        await electron.savePDF();
      } finally {
        await restoreCharts();
      }
    } catch (e) {
      console.error(e);
      setError(pdfErrorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={exportToPDF}
        disabled={exporting}
        aria-label="Exportar PDF"
        title="Exportar PDF"
        className={styles.exportButton}
      >
        <Icon src={exportPdfIcon} className={styles.exportButtonIcon} />
      </button>
      <Modal
        open={error !== null}
        onClose={closeError}
        title="No se pudo guardar el PDF"
        className={styles.errorModal}
      >
        <p role="alert">{error}</p>
      </Modal>
    </>
  );
}

function Layout() {
  const { pathname } = useLocation();
  // The open tab's color, used by its whole page; Inicio's when it's none
  const color =
    EXPERIMENTS.find(({ path }) => pathname.startsWith(`${path}/`))?.color ??
    "yellow";

  return (
    <>
      <nav className={`${styles.nav} ${styles.tabColors[color]}`}>
        <div className={styles.tabList}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => tabClass("yellow", isActive)}
          >
            Inicio
          </NavLink>
          {EXPERIMENTS.map((experiment) => (
            <ExperimentTab key={experiment.path} {...experiment} />
          ))}
        </div>
        <ExportPDFButton />
      </nav>
      <main className={`${styles.page} ${styles.tabColors[color]}`}>
        <Outlet />
      </main>
    </>
  );
}

const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <App /> },
      { path: "/ELISA/calculations", element: <ELISACalculations /> },
      // key: without it, React would keep one experiment's file when switching
      // to another, as both use the same component
      {
        path: "/ELISA/files",
        element: (
          <PlateFileSelection
            key="/ELISA"
            name="ELISA"
            calculationsPath="/ELISA/calculations"
            title="Tabla"
          />
        ),
      },
      {
        path: "/ProteinAssay/calculations",
        element: <ProteinAssayCalculations />,
      },
      { path: "/ProteinAssay/files", element: <ProteinAssayFileSelection /> },
      { path: "/MTT/calculations", element: <MTTCalculations /> },
      {
        path: "/MTT/files",
        element: (
          <PlateFileSelection
            key="/MTT"
            name="MTT"
            calculationsPath="/MTT/calculations"
            title="Absorbancia a 570 nm"
            withReference
            withConcentrations
          />
        ),
      },
    ],
  },
]);

export default function Router() {
  return <RouterProvider router={router} />;
}
