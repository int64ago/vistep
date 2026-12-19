import { t } from '../../i18n';
import { useRef } from 'react';
import Studio from './Studio';
import PrinterFlat from './PrinterFlat';
import { createPrinter, type PrinterVisualState } from './printerModel';
export default function PrinterStudio(
  props: PrinterVisualState & {
    className?: string;
    preview?: { mark: (x: number, y: number) => void; onFailure: () => void; onReady: () => void };
  },
) {
  const current = useRef(props);
  current.current = props;
  return (
    <Studio
      className={props.className}
      label={t('激光打印机三维拆解：感光鼓、激光扫描器、传动齿轮、转印辊和定影器')}
      cameraPosition={props.preview ? [6.6, 7.1, 11.9] : [8, 6.5, 10]}
      target={props.preview ? [0, 1.02, 0] : [0, 1.1, 0]}
      span={props.preview ? 11.15 : 11.2}
      exposure={props.preview ? 0.91 : undefined}
      onFallback={props.preview?.onFailure}
      onReady={props.preview?.onReady}
      create={(context) => createPrinter(context, () => current.current, props.preview?.mark)}
      fallback={<PrinterFlat {...props} />}
    />
  );
}
