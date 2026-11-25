import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import NavBar from '../components/NavBar.jsx';
import useAuth from '../hooks/useAuth.js';
import Icon from '../components/Icon.jsx';
import TaskForm, { Modal } from '../components/TaskForm.jsx';
import NetworkPanel from '../components/NetworkPanel.jsx';
import useConnectivity from '../hooks/useConnectivity.js';
import ConnectionBadge from '../pwa/ConnectionBadge.jsx';
import UpdatePrompt from '../pwa/UpdatePrompt.jsx';
import { createAssignment, removeAssignment, updateAssignment } from '../store/thunks/assignmentsThunks.js';
import { clearMutationError } from '../store/slices/assignmentsSlice.js';
import { dismissNotice, showNotice } from '../store/slices/notificationsSlice.js';
import { selectIsSaving, selectMutationError } from '../store/selectors/assignmentsSelectors.js';
import { selectNotice } from '../store/selectors/notificationsSelectors.js';

export default function RootLayout() {
  const { user, loading: authLoading } = useAuth();
  const dispatch = useDispatch();
  const busy = useSelector(selectIsSaving);      // derived from the mutation status in the store
  const error = useSelector(selectMutationError);
  const notice = useSelector(selectNotice);
  const [editor, setEditor] = useState(null);     // modal state is temporary UI state, so it stays local
  const [removing, setRemoving] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { online } = useConnectivity();
  const wasOnline = useRef(online);
  const page = location.pathname.split('/')[1] || 'Home';

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${page[0].toUpperCase() + page.slice(1)} | StudyFlow`;
  }, [location.pathname, page]);

  // Tell the user when the connection drops or comes back.
  useEffect(() => {
    if (wasOnline.current === online) return;
    wasOnline.current = online;
    dispatch(online
      ? showNotice('You are back online.', 'success')
      : showNotice('You are offline. Saved assignments and visited pages still work.', 'info'));
  }, [online, dispatch]);

  function openEditor(item = null) { dispatch(clearMutationError()); setEditor({ item }); }
  function openRemove(item) { dispatch(clearMutationError()); setRemoving(item); }

  // Writes are Redux thunks. Their success / failure notices come from the notifications slice and the
  // list and details refresh themselves because the assignments slice marks them stale.
  async function save(type, item, values) {
    if (busy) return;
    try {
      if (type === 'create') {
        const created = await dispatch(createAssignment(values)).unwrap();
        setEditor(null);
        navigate(`/assignments/${created.id}`);
      } else if (type === 'remove') {
        await dispatch(removeAssignment({ id: item.id, title: item.title })).unwrap();
        setRemoving(null);
        navigate('/assignments');
      } else {
        await dispatch(updateAssignment({ id: item.id, changes: values })).unwrap();
        setEditor(null);
      }
    } catch { /* the slice already stored the error and showed the notice */ }
  }

  const context = { busy, openEditor, openRemove,
    complete: (task) => save('update', task, { status: task.status === 'Completed' ? 'To do' : 'Completed' }) };

  return <div className="app-shell">
    <a className="skip-link" href="#main" onClick={(event) => { event.preventDefault(); document.getElementById('main').focus(); }}>Skip to content</a>
    <NavBar />
    <main id="main" className="main-content" tabIndex={-1}>
      <header className="topbar"><span><span className="breadcrumb">Workspace</span><span className="slash">/</span><span className="capitalize">{page}</span></span><span className="topbar-right"><span className="topbar-status"><ConnectionBadge /></span><Link to={user ? "/profile" : "/login"} className="login-link"><Icon name="cap" size={18} />Student workspace <span>{authLoading ? "Checking session…" : user ? "My profile ↗" : "Log in ↗"}</span></Link></span></header>
      {busy && <div className="notice info" role="status"><span className="spinner small" />Saving your assignment…</div>}
      {notice && <div className={`notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}><span>{notice.message}</span><button aria-label="Dismiss notification" onClick={() => dispatch(dismissNotice())}><Icon name="close" size={16} /></button></div>}
      <Outlet context={context} />
      <NetworkPanel />
      <footer className="page-footer"><span>StudyFlow · A calmer place to get things done.</span><span>Karas Yerassyl · KBTU</span></footer>
    </main>
    <UpdatePrompt />
    {editor && <TaskForm item={editor.item} busy={busy} error={error} onClose={() => !busy && setEditor(null)} onSave={(values) => save(editor.item ? 'update' : 'create', editor.item, values)} />}
    {removing && <Modal title="Remove this assignment?" busy={busy} onClose={() => !busy && setRemoving(null)}><p className="remove-description">“{removing.title}” will be removed from this browser.</p>{error && <p role="alert" className="inline-error">{error}</p>}<div className="modal-actions"><button autoFocus className="button secondary" disabled={busy} onClick={() => setRemoving(null)}>Keep assignment</button><button className="button danger" disabled={busy} onClick={() => save('remove', removing)}>Yes, remove</button></div></Modal>}
  </div>;
}
