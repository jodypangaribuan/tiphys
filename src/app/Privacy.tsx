import { PrivacyEye, Keyboard } from '@/shared/icons';
import { modifier } from './navigation';
import ship from '@/shared/ui/ship.svg';
import mark from '@/shared/ui/mark.svg';

export function Privacy({ restore }: { restore: () => void }) {
  return (
    <section className="privacy">
      <div className="privacy-art" aria-hidden="true">
        <img src={ship} alt="" />
        <strong>Tiphys</strong>
        <span>Terminal workspace</span>
      </div>
      <div className="privacy-actions">
        <img width="42" height="42" alt="" src={mark} />
        <h1>Workspace hidden</h1>
        <p>Screen privacy is on. Your sessions stay open.</p>
        <button autoFocus onClick={restore}>
          <PrivacyEye width={17} height={17} />
          Show workspace
        </button>
        <small>
          <Keyboard width={16} height={16} />
          {modifier} Shift B
        </small>
      </div>
    </section>
  );
}
