import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { Modal } from "../Modal";
import { WellMenu } from "../PlateMenu/WellMenu";
import { PlateDots } from "../PlateTable/PlateDots";
import type { LabelsPlate } from "../PlateTable/plate";
import { DilutionsTable, type DilutionsProps } from "./DilutionsTable";
import { styles } from "./PlateTools.styles";

type Props = {
  /** Where the menu is open; null while it is closed */
  menu: { x: number; y: number } | null;
  onCloseMenu: () => void;
  setLabels: Dispatch<SetStateAction<LabelsPlate>>;
} & DilutionsProps;

/** The menu of the plate's corner button, and the modals it opens: to label
 *  the wells and to set their dilutions */
export const PlateTools = ({
  menu,
  onCloseMenu,
  setLabels,
  ...dilutionsProps
}: Props) => {
  const [tool, setTool] = useState<"labels" | "dilutions" | null>(null);
  const closeTool = useCallback(() => setTool(null), []);

  return (
    <>
      {menu && (
        <WellMenu
          x={menu.x}
          y={menu.y}
          onClose={onCloseMenu}
          items={[
            { label: "Etiquetar", onSelect: () => setTool("labels") },
            {
              label: "Establecer diluciones",
              onSelect: () => setTool("dilutions"),
            },
          ]}
        />
      )}
      <Modal open={tool === "labels"} onClose={closeTool} title="Etiquetas">
        <PlateDots labels={dilutionsProps.labels} setLabels={setLabels} />
      </Modal>
      <Modal
        open={tool === "dilutions"}
        onClose={closeTool}
        title="Diluciones"
        className={styles.dilutionsModal}
      >
        <DilutionsTable {...dilutionsProps} />
      </Modal>
    </>
  );
};
