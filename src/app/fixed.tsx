// "all fixed!": shown after you confirm the end time of a session that ended on its own,
// so you see the points you got (v1.1, from the usability test).
import { PointsSummary } from '../components/PointsSummary';

export default function Fixed() {
  return <PointsSummary fixed />;
}
