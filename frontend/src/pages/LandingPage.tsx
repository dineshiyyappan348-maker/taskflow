import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, BarChart3, CalendarDays, CheckSquare, Dumbbell, Sparkles, WandSparkles } from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { CinematicBackdrop } from '@/components/experience/CinematicBackdrop';
import { OrbitVisual } from '@/components/experience/OrbitVisual';
import { CursorSpotlight, StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives';

const features = [
  { icon: CheckSquare, title: 'Tasks & planning', text: 'Organize priorities, deadlines and your daily plan in one place.' },
  { icon: CalendarDays, title: 'Calendar & notes', text: 'Keep schedules and ideas close to the work they support.' },
  { icon: WandSparkles, title: 'AI assistant', text: 'Explore suggestions and review proposed changes before applying them.' },
  { icon: Dumbbell, title: 'Fitness & habits', text: 'Track workouts, rest days and daily habits at your own pace.' },
  { icon: BarChart3, title: 'Reports & insights', text: 'Understand patterns using your recorded activity and progress.' },
];

export function LandingPage() {
  return (
    <div className="experience-page">
      <CinematicBackdrop />
      <CursorSpotlight />
      <header className="experience-header">
        <div className="experience-nav">
          <Link to="/landing" className="experience-brand"><BrandLogo /><span>TaskFlow <b>AI</b></span></Link>
          <nav className="experience-links" aria-label="Main navigation">
            <a href="#features">Features</a><a href="#workspace">Workspace</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link className="experience-signin" to="/auth">Sign in</Link>
            <Link className="experience-primary experience-nav-cta" to="/auth">Get Started <ArrowRight size={16} /></Link>
          </div>
        </div>
      </header>
      <main className="experience-main">
        <section className="experience-hero" id="workspace">
          <div className="hero-copy">
            <div className="experience-eyebrow"><Sparkles size={14} /> INTELLIGENT WORKSPACE</div>
            <motion.h1 className="hero-title" initial="hidden" animate="visible"
              variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.065 } } }}>
              {['Your', 'productivity.', 'Reimagined', 'with', 'AI.'].map((word, i) => (
                <React.Fragment key={word}>
                  {i === 2 && <br />}
                  <motion.span className={i >= 2 ? 'hero-gradient' : ''} variants={{
                    hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45 } }
                  }}>{word}{i !== 1 && i !== 4 ? ' ' : ''}</motion.span>
                </React.Fragment>
              ))}
            </motion.h1>
            <p className="hero-description">One intelligent workspace to organize your tasks, manage your schedule, track your fitness and understand your progress.</p>
            <div className="hero-actions">
              <a className="experience-primary" href="#features">Explore TaskFlow <ArrowDown size={17} /></a>
              <Link className="experience-secondary" to="/auth">Get Started <ArrowRight size={17} /></Link>
            </div>
          </div>
          <div className="hero-visual-wrap">
            <div className="visual-caption"><span className="visual-dot" /> TASKFLOW / CORE</div>
            <OrbitVisual interactive />
            <div className="visual-index">01 / 05 <span>WORKSPACE INTELLIGENCE</span></div>
          </div>
        </section>
        <section id="features" className="experience-features">
          <div className="feature-heading">
            <div><div className="experience-eyebrow">WORKSPACE TOOLS</div>
              <h2>Everything in one flow.</h2></div>
            <p>Move between planning, tracking and reflection in a single workspace.</p>
          </div>
          <StaggerGroup className="experience-feature-grid">
            {features.map(({ icon: Icon, title, text }, i) => <StaggerItem key={title}>
              <article className="experience-feature">
                <div className="feature-icon"><Icon size={21} /></div>
                <span className="feature-number">0{i + 1}</span>
                <h3>{title}</h3><p>{text}</p>
              </article>
            </StaggerItem>)}
          </StaggerGroup>
        </section>
        <footer className="experience-footer"><span>TaskFlow AI</span><Link to="/auth">Open workspace <ArrowRight size={14} /></Link></footer>
      </main>
    </div>
  );
}
export default LandingPage;

