import { t } from '../i18n';
import { Component, lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import Showcase from './lab/Showcase';
import { experimentLoaders, type ExperimentSlug } from '../data/experiments';
import type { Film, FilmSelection, Soundtrack } from '../lib/film';
// A page mounts one scene. Keep its lazy component stable on re-render and
// avoid allocating a React wrapper for every other catalog entry.
type SceneComponent = ComponentType<{ variant?: string }>;
const experiments = new Map<ExperimentSlug, SceneComponent>();
function sceneFor(slug: ExperimentSlug): SceneComponent {
  let scene = experiments.get(slug);
  if (!scene) {
    scene = lazy<ComponentType>(experimentLoaders[slug]);
    experiments.set(slug, scene);
  }
  return scene;
}
class Boundary extends Component<
  {
    children: ReactNode;
  },
  {
    failed: boolean;
  }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="error-state" role="alert">
        <h2>{t('实验暂时没能打开')}</h2>
        <p>{t('可以重新加载试试，下方的原理讲解仍然可以阅读。')}</p>
        <button className="btn primary" onClick={() => location.reload()}>
          {t('重新加载')}
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function Experiment({
  slug,
  film,
  track,
  selection,
}: {
  slug: ExperimentSlug;
  film: Film;
  track?: Soundtrack;
  selection?: FilmSelection;
}) {
  // The inline gate in Base.astro marked this browser; do not load an engine that cannot run.
  if (document.documentElement.hasAttribute('data-unsupported')) return null;
  const Scene = sceneFor(slug);
  return (
    <Boundary>
      <Suspense
        fallback={
          <div className="lab-loading" role="status">
            {t('正在准备实验…')}
          </div>
        }
      >
        <Showcase slug={slug} film={film} track={track} selection={selection}>
          <Scene variant={selection?.variant} />
        </Showcase>
      </Suspense>
    </Boundary>
  );
}
