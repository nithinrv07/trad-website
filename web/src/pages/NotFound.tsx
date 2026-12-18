import { Link } from 'react-router-dom';
import { PageShell } from '../components/UI/PageShell';

export default function NotFound() {
  return (
    <PageShell eyebrow="404" title="This doorway leads nowhere" tamil="வழி இல்லை">
      <p className="max-w-lg text-[15px] text-muted">The page you were looking for isn’t in the mansion. Perhaps it was moved to another room.</p>
      <div className="mt-6 flex flex-wrap gap-3"><Link to="/" className="btn-maroon">Back to the street</Link><Link to="/gallery" className="btn-ghost">Browse the gallery</Link></div>
    </PageShell>
  );
}
