import { RouteSearchForm } from '../components/home/RouteSearchForm';
import { CityHero } from '../components/three/CityHero';
import { AiIntro, CommunityUpdates, FinalCta, HowItWorks, OfflineAccess, PopularRoutes, QuickAccess } from '../components/home/Sections';

export default function Home() {
  return (
    <>
      <section className="wrap grid items-center gap-8 py-8 md:py-12 lg:grid-cols-[5fr_7fr]">
        <div>
          <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">Every route, <span className="text-primary">within reach<span className="text-gold">.</span></span></h1>
          <p className="my-5 max-w-md text-lg text-muted">Discover local transport routes, estimate your fare, and find smarter ways to reach your destination.</p>
          <RouteSearchForm />
        </div>
        <CityHero />
      </section>
      <QuickAccess /><HowItWorks /><PopularRoutes /><AiIntro /><CommunityUpdates /><OfflineAccess /><FinalCta />
    </>
  );
}
