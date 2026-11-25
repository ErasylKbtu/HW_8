import { useState } from 'react';
import { Link } from 'react-router';
import { useDashboard } from '../hooks/useAssignments.js';
import Icon from '../components/Icon.jsx';
import { ErrorView, Loading } from '../components/StateViews.jsx';

function Breakdown({ title, groups, total, parameter, course }) {
  return <section className="panel breakdown"><h2>{title}</h2><p>A clearer picture of your workload.</p><div className="breakdown-rows">{groups.map(([name, count]) => {
    const params = new URLSearchParams({ [parameter]: name });
    if (course) params.set('course', course);
    return <Link key={name} to={`/assignments?${params}`} className="breakdown-row"><span>{name}</span><strong>{count}</strong><div className="breakdown-track"><span style={{ width: `${total ? count / total * 100 : 0}%` }} /></div></Link>;
  })}</div></section>;
}

export default function Dashboard() {
  const [course, setCourse] = useState(''); // temporary UI state stays local
  const { loading, failed, error, reload, stats, courses } = useDashboard(course);
  if (loading) return <Loading text="Calculating your dashboard…" />;
  if (failed) return <ErrorView message={error.message} onRetry={reload} />;
  const cards = [['Open assignments', stats.open, 'book', 'On your radar'], ['Focus time', `${stats.hours} hrs`, 'clock', 'For open assignments'], ['Completed', stats.completed, 'check', `${stats.progress}% of selected tasks`], ['Overdue', stats.overdue, 'calendar', 'Open tasks past their due date']];
  return <>
    <section className="page-heading"><div><p className="eyebrow">SEE THE BIGGER PICTURE</p><h1>A little perspective<span>.</span></h1><p>Your workload and progress, in one clear view.</p></div><Link to="/assignments" className="button secondary">View assignments <Icon name="arrow" size={16} /></Link></section>
    <div className="dashboard-controls"><label>Filter dashboard by course<select value={course} onChange={(event) => setCourse(event.target.value)}><option value="">All courses</option>{courses.map((name) => <option key={name}>{name}</option>)}</select></label><p>{stats.total} assignments in this view</p><button className="button reload-button" onClick={reload}>Reload</button></div>
    <section className="stats dashboard-stats" aria-label="Dashboard statistics">{cards.map(([label, value, icon, note], i) => <article className="stat-card" key={label}><span className={`stat-icon ${i === 1 ? 'warm' : i === 2 ? 'lilac' : ''}`}><Icon name={icon} /></span><div><p>{label}</p><strong>{value}</strong></div><span className="stat-note">{note}</span></article>)}</section>
    {!stats.total && <p className="notice info" role="status">No assignments in this view. Select another course or add an assignment.</p>}
    <div className="breakdowns"><Breakdown title="By status" total={stats.total} parameter="status" course={course} groups={stats.byStatus} /><Breakdown title="By course" total={stats.total} parameter="course" course={course} groups={stats.byCourse} /></div>
  </>;
}
