import { assetPath } from '../lib/asset-path';
import './globals.css';
import '../styles/cohesion.css';
import '../styles/intro-hero.css';
import '../styles/reward-sequence.css';
import '../styles/native-motion.css';
import '../styles/continuous-canvas.css';
import '../styles/product-motion.css';
import '../styles/spatial-motion.css';
import '../styles/particle-field.css';
import '../styles/recap-film.css';
import '../styles/continuous-story.css';
import '../styles/reference-experiment.css';
import '../styles/support.css';

const origin = process.env.MOMENTUM_SITE_ORIGIN || 'http://localhost:48321';
const siteUrl = new URL(assetPath('/'), origin);
const imageUrl = new URL(assetPath('/images/today.png'), origin);

export const metadata = {
  metadataBase: new URL(origin),
  ...(process.env.MOMENTUM_SITE_ORIGIN ? { alternates: { canonical: siteUrl.href } } : {}),
  title: 'Momentum. — Do the work. Earn the moment.',
  description: 'A native, local-first workspace for the things you want to get done. Plan, capture, focus and earn your daily recap.',
  icons: { icon: assetPath('/images/icon.png') },
  openGraph: {
    title: 'Momentum.',
    description: 'Do the work. Earn the moment.',
    url: siteUrl,
    images: [imageUrl]
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" style={{
      '--material-image': 'none',
      '--material-retina-image': 'none',
    }}>
      <body>{children}</body>
    </html>
  );
}
