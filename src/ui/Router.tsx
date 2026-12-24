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
import { PlateFileSelection } from "./components/PlateFiles";
import ELISACalculations from "./Screens/ELISA/Calculations";
import MTTCalculations from "./Screens/MTT/Calculations";
import ProteinAssayCalculations from "./Screens/ProteinAssay/Calculations";
import ProteinAssayFileSelection from "./Screens/ProteinAssay/FileSelection";
import { styles, type TabColor } from "./Layout.styles";

/** The experiments' tabs, in order */
const EXPERIMENTS: { path: string; label: string; color: TabColor }[] = [
  { path: "/ELISA", label: "ELISA 96", color: "blue" },
  { path: "/ProteinAssay", label: "Colorimétricos", color: "red" },
  { path: "/MTT", label: "MTT", color: "green" },
];

const tabClass = (color: TabColor, isActive: boolean) =>
  `${isActive ? styles.activeTab : styles.tab} ${styles.tabColors[color]}`;

/** An experiment's tab. A NavLink is only active on its own path
 *  (/ELISA/files and below); this one is active on every /ELISA/... screen */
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
      { path: "/ProteinAssay/calculations", element: <ProteinAssayCalculations /> },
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
