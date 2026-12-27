import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { BoardView, KO_LABELS, setMediaOrigins, type Adapter, type Board } from '@iyulab/u-board';
import { getBoard, listConnectors, apiClock, type ConnectorSummary } from '../api-client.js';
import { HttpConnectorAdapter } from '../http-connector-adapter.js';
import './BoardEditorPage.css';
import { Alert } from '../design-system/Alert.js';
import { Loading } from '../design-system/Loading.js';

type Shown = {
  name: string;
  board: Board;
  elementOrigins: readonly string[];
  linkOrigins?: readonly string[];
  elementFrames: string | undefined;
};

/**
 * A board as the people who use it see it: drawn as it is stored, with no editor around it. A trigger that asks for
 * another board (`go-to-board`) opens that board's own screen here, so a board that leads to others can be walked
 * through without ever entering the editor. The values of the board's variables are in the address (`?v.line=L2`): what a
 * click on the board chooses is kept there, and what the board before this one hands over arrives there.
 */
export function BoardViewPage({ workspaceId }: { workspaceId: string }) {
  const { boardId } = useParams<{ boardId: string }>();
  // `?scripts=off` opens the board without running its script elements, as the editor does.
  const [searchParams, setSearchParams] = useSearchParams();
  const scriptsOff = searchParams.get('scripts') === 'off';
  const variables = Object.fromEntries([...searchParams].filter(([key]) => key.startsWith('v.')).map(([key, value]) => [key.slice(2), value]));
  const navigate = useNavigate();
  const [shown, setShown] = useState<Shown | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [connectors, setConnectors] = useState<ConnectorSummary[] | null>(null);
  const [connectorsError, setConnectorsError] = useState<string | null>(null);

  useEffect(() => {
    // A board opened after another must not be overwritten by the first one's late answer.
    let cancelled = false;
    setShown(null);
    setLoadError(null);
    getBoard(workspaceId, boardId!)
      .then(board => {
        if (cancelled) return;
        // Before the first widget of the board is drawn: the page reads the list each time a widget draws.
        setMediaOrigins(board.mediaOrigins ?? ['self']);
        setShown({
          name: board.name,
          board: board.document,
          elementOrigins: board.elementOrigins ?? [],
          linkOrigins: board.linkOrigins,
          elementFrames: board.elementFrames,
        });
      })
      .catch(() => {
        if (!cancelled) setLoadError('보드를 불러오지 못했습니다');
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceId, boardId]);

  useEffect(() => {
    listConnectors(workspaceId)
      .then(res => setConnectors(res.connectors))
      .catch(() => {
        setConnectorsError('데이터소스 목록을 불러오지 못했습니다');
        setConnectors([]);
      });
  }, [workspaceId]);

  const adapters: readonly Adapter[] = useMemo(
    () => (connectors ?? []).map(c => new HttpConnectorAdapter(workspaceId, c.id, c.attribution, c.type === 'static' && c.sample)),
    [workspaceId, connectors]
  );

  const header = (
    <header className="ub-editor-header">
      <Link className="ub-editor-header__back" to="/boards">
        ◂ 보드 목록으로
      </Link>
      <h1 className="ub-editor-header__title">{shown?.name ?? ''}</h1>
      <span className="ub-editor-header__status" />
      <div className="ub-editor-header__actions">
        <Link className="ub-editor-header__back" to={`/boards/${encodeURIComponent(boardId!)}/edit`}>편집</Link>
      </div>
    </header>
  );

  if (loadError)
    return (
      <div className="ub-editor">
        {header}
        <Alert>{loadError}</Alert>
      </div>
    );
  // The board reads its lists as it opens, so it waits for the data sources they come from.
  if (!shown || !connectors)
    return (
      <div className="ub-editor">
        {header}
        <Loading />
      </div>
    );

  // The server serves the frames the board's script elements run in under this address — none while opened with
  // scripts off, so no element code runs.
  const elementFrames = scriptsOff ? undefined : (shown.elementFrames ?? `/api/element-frames/${encodeURIComponent(boardId!)}`);

  return (
    <div className="ub-editor">
      {header}
      {connectorsError && <Alert>{connectorsError}</Alert>}
      <div className="ub-editor-body">
        <div className="ub-editor-canvas">
          <BoardView
            key={boardId}
            board={shown.board}
            variables={variables}
            onVariable={({ variable, value }) =>
              setSearchParams(now => { now.set(`v.${variable}`, value); return now; }, { replace: true })
            }
            adapters={adapters}
            ariaLabel={shown.name}
            labels={KO_LABELS}
            clock={apiClock.now}
            elementOrigins={shown.elementOrigins}
            linkOrigins={shown.linkOrigins}
            elementFrames={elementFrames}
            boardId={boardId}
            onNavigate={({ board, variables: handed }) => {
              const query = new URLSearchParams(Object.entries(handed ?? {}).map(([name, value]) => [`v.${name}`, value])).toString();
              navigate(`/boards/${encodeURIComponent(board)}${query && `?${query}`}`);
            }}
          />
        </div>
      </div>
    </div>
  );
}
