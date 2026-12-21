import { styles } from "./App.styles";

function App() {
  return (
    <section className={styles.page}>
      {/* role="note": screen readers announce it as an aside to the page */}
      <aside role="note" className={styles.notice}>
        <h2 className={styles.noticeTitle}>Aviso importante</h2>
        <ul className={styles.noticeList}>
          <li>Esta es una aplicación de libre acceso.</li>
          <li>
            No está asociada ni avalada por ningún fabricante de lectores de
            microplacas. Los nombres de equipos y marcas se usan solo para
            indicar con qué archivos es compatible.
          </li>
          <li>
            Puede tener errores en la lectura de archivos o en los cálculos.
            Corroborá siempre los resultados antes de usarlos.
          </li>
        </ul>
      </aside>
    </section>
  );
}

export default App;
