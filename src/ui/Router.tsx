import {
  createHashRouter,
  Link,
  NavLink,
  Outlet,
  RouterProvider,
  useMatch,
} from "react-router";
import App from "./App";
import ELISACalculations from "./Screens/ELISA/Calculations";
import ELISAFileSelection from "./Screens/ELISA/FileSelection";
import { styles } from "./Layout.styles";

const tabClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? styles.activeTab : styles.tab;

function Layout() {
  const inElisa = useMatch("/ELISA/*") !== null;

  return (
    <>
      <nav className={styles.nav}>
        <div className={styles.tabList}>
          <NavLink to="/" end className={tabClass}>
            Inicio
          </NavLink>
          {/* A NavLink is only active on its own path (/ELISA/files and
              below); this tab is active on every /ELISA/... screen */}
          <Link
            to="/ELISA/files"
            className={tabClass({ isActive: inElisa })}
            aria-current={inElisa ? "page" : undefined}
          >
            ELISA 96
          </Link>
        </div>
      </nav>
      <main>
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
      { path: "/ELISA/files", element: <ELISAFileSelection /> },
    ],
  },
]);

export default function Router() {
  return <RouterProvider router={router} />;
}
