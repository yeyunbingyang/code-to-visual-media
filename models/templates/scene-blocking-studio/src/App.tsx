import { useEffect, useRef, useState } from 'react'
import { Aperture, Box, Camera, Download, Layers3, Move3D, Plus, Rotate3D, Save, Trash2, UserRound } from 'lucide-react'
import { SceneViewport, type Selection, type ViewportHandle } from './SceneViewport'
import { aspectValue, createProject, duplicateShot, isSceneProject, newId, type ActorState, type Prop, type SceneProject, type Shot, type Transform, type Vec3 } from './model'
import { editableBones, poseNames, posePresets, type PoseName } from './poses'
import { characterModelDefaults, characterModels, type CharacterModelId } from './characters'
import './App.css'

type ProjectSummary = { id: string; name: string; shotCount: number }

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || `请求失败：${response.status}`)
  return body as T
}

function VectorFields({ value, onChange, step = 0.1 }: { value: Vec3; onChange: (value: Vec3) => void; step?: number }) {
  return <div className="vector-fields">{(['X', 'Y', 'Z'] as const).map((axis, index) => <label key={axis}><span>{axis}</span><input type="number" step={step} value={Number(value[index].toFixed(2))} onChange={event => onChange(value.map((item, at) => at === index ? Number(event.target.value) : item) as Vec3)} /></label>)}</div>
}

function TransformEditor({ value, onChange }: { value: Transform; onChange: (value: Transform) => void }) {
  return <><label className="field-label">位置 · 米</label><VectorFields value={value.position} onChange={position => onChange({ ...value, position })} /><label className="field-label">旋转 · 度</label><VectorFields value={value.rotation} step={1} onChange={rotation => onChange({ ...value, rotation })} /><label className="field-label">缩放</label><VectorFields value={value.scale} onChange={scale => onChange({ ...value, scale })} /></>
}

function App() {
  const [project, setProject] = useState<SceneProject>(() => createProject())
  const [shotId, setShotId] = useState('')
  const [selection, setSelection] = useState<Selection>(null)
  const [mode, setMode] = useState<'translate' | 'rotate'>('translate')
  const [bone, setBone] = useState('upperarm_l')
  const [poseDragEnabled, setPoseDragEnabled] = useState(false)
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [message, setMessage] = useState('拖动视口环绕相机，选中对象后可移动或旋转。')
  const [stoppingService, setStoppingService] = useState(false)
  const [panel, setPanel] = useState<'scene' | 'actor'>('scene')
  const stopDialog = useRef<HTMLDialogElement>(null)
  const viewport = useRef<ViewportHandle>(null)
  const shot = project.shots.find(item => item.id === shotId) || project.shots[0]
  const actor = selection?.kind === 'actor' ? shot.actors.find(item => item.id === selection.id) : undefined
  const prop = selection?.kind === 'prop' ? project.environment.props.find(item => item.id === selection.id) : undefined

  useEffect(() => {
    api<{ projects: ProjectSummary[] }>('/api/projects').then(data => {
      setProjects(data.projects)
      const last = localStorage.getItem('studio:last-project')
      if (last && data.projects.some(item => item.id === last)) void openProject(last)
    }).catch(() => setMessage('本地服务未连接，请使用 scripts/start.bat 启动。'))
  }, [])

  useEffect(() => {
    if (panel !== 'actor' || !shot.actors.length) return
    if (selection?.kind !== 'actor' || !shot.actors.some(item => item.id === selection.id)) {
      setSelection({ kind: 'actor', id: shot.actors[0].id })
    }
  }, [panel, shot.id, shot.actors, selection])

  async function stopService() {
    setStoppingService(true)
    try {
      await api('/api/shutdown', { method: 'POST' })
      setMessage('服务已退出。')
    } catch {
      setMessage('退出服务失败，请重试。')
      setStoppingService(false)
    }
  }

  function updateShot(change: (value: Shot) => Shot) {
    setProject(previous => ({ ...previous, shots: previous.shots.map(item => item.id === shot.id ? change(item) : item) }))
  }
  function updateActor(change: (value: ActorState) => ActorState) {
    if (actor) updateShot(value => ({ ...value, actors: value.actors.map(item => item.id === actor.id ? change(item) : item) }))
  }
  function setCharacterModel(modelId: CharacterModelId) {
    const colors = characterModelDefaults[modelId]
    updateActor(item => ({ ...item, modelId, skinColor: colors.skin, outfitColor: colors.outfit, hairColor: colors.hair, accentColor: colors.accent }))
  }
  function updateProp(change: (value: Prop) => Prop) {
    if (prop) setProject(previous => ({ ...previous, environment: { ...previous.environment, props: previous.environment.props.map(item => item.id === prop.id ? change(item) : item) } }))
  }
  function updateTransform(value: Transform) {
    if (selection?.kind === 'actor') updateActor(item => ({ ...item, transform: value }))
    if (selection?.kind === 'prop') updateProp(item => ({ ...item, transform: value }))
  }
  function updateBonePose(actorId: string, pose: Record<string, Vec3>, poseSpace: 'character' = 'character') {
    updateShot(value => ({ ...value, actors: value.actors.map(item => item.id === actorId ? { ...item, pose, poseSpace } : item) }))
  }
  async function saveProject(value = project) {
    try {
      await api(`/api/projects/${value.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) })
      localStorage.setItem('studio:last-project', value.id)
      setProjects((await api<{ projects: ProjectSummary[] }>('/api/projects')).projects)
      setMessage(`已保存「${value.name}」`)
    } catch (error) { setMessage(String(error)) }
  }
  async function openProject(id: string) {
    try {
      const loaded = await api<SceneProject>(`/api/projects/${id}`)
      if (!isSceneProject(loaded)) throw new Error('项目文件格式无效')
      setProject(loaded); setShotId(loaded.shots[0].id); setSelection(null)
      localStorage.setItem('studio:last-project', loaded.id)
      setMessage(`已打开「${loaded.name}」`)
    } catch (error) { setMessage(String(error)) }
  }
  function addShot() {
    const next = duplicateShot(shot, project.shots.length + 1)
    setProject(previous => ({ ...previous, shots: [...previous.shots, next] }))
    setShotId(next.id); setSelection(null)
    setMessage('新镜头已复制当前机位和演员状态；可以独立调整。')
  }
  function addActor() {
    const name = `演员 ${String.fromCharCode(65 + shot.actors.length)}`
    const next: ActorState = { id: newId(), name, modelId: 'female', skinColor: '#ffffff', outfitColor: '#ffffff', hairColor: '#ffffff', accentColor: '#ffffff', markerColor: '#c39760', transform: { position: [shot.actors.length * 1.2, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, poseSpace: 'character', pose: {} }
    setProject(previous => ({ ...previous, shots: previous.shots.map(item => ({ ...item, actors: [...item.actors, structuredClone(next)] })) }))
    setSelection({ kind: 'actor', id: next.id })
  }
  function removeSelected() {
    if (!selection) return
    if (selection.kind === 'actor') setProject(previous => ({ ...previous, shots: previous.shots.map(item => ({ ...item, actors: item.actors.filter(value => value.id !== selection.id) })) }))
    else setProject(previous => ({ ...previous, environment: { ...previous.environment, props: previous.environment.props.filter(value => value.id !== selection.id) } }))
    setSelection(null)
  }
  function applyPreset(name: PoseName) {
    updateActor(value => ({ ...value, poseSpace: 'character', pose: structuredClone(posePresets[name]), seat: name === '坐姿预演' ? 'chair' : undefined }))
  }

  const aspect = aspectValue(shot.aspect)
  return <div className="app-shell">
    <header className="topbar"><div className="brand"><span className="brand-mark"><Aperture size={20} /></span><span><strong>STAGE / 3D</strong><small>3D 分镜站位工作台</small></span></div><div className="project-controls"><input aria-label="项目名称" value={project.name} onChange={event => setProject(previous => ({ ...previous, name: event.target.value }))} /><button onClick={() => { const next = createProject(); setProject(next); setShotId(next.shots[0].id); setSelection(null) }}><Plus size={15} />新建</button><select aria-label="打开项目" value="" onChange={event => void openProject(event.target.value)}><option value="">打开项目</option>{projects.map(item => <option key={item.id} value={item.id}>{item.name} · {item.shotCount} 镜头</option>)}</select><button className="primary" onClick={() => void saveProject()}><Save size={15} />保存项目</button><button disabled={stoppingService} onClick={() => stopDialog.current?.showModal()}>退出服务</button></div></header>
    <aside className="left-sidebar"><div className="side-heading">镜头列表<button title="添加镜头" onClick={addShot}><Plus size={17} /></button></div><div className="shot-list">{project.shots.map((item, index) => <button key={item.id} className={`shot-card ${item.id === shot.id ? 'active' : ''}`} onClick={() => { setShotId(item.id); setSelection(null) }}><span>{String(index + 1).padStart(2, '0')}</span><span><strong>{item.name}</strong><small>{item.aspect} · {item.actors.length} 位演员</small></span><Camera size={15} /></button>)}</div><div className="side-heading secondary">共享场景 <small>{project.environment.props.length} 道具</small></div><div className="asset-list"><div className="asset-item"><Layers3 size={16} />房间环境</div>{project.environment.props.map(item => <button key={item.id} className={`asset-item ${selection?.id === item.id ? 'selected' : ''}`} onClick={() => { setSelection({ kind: 'prop', id: item.id }); setPanel('scene') }}><Box size={16} />{item.name}</button>)}</div><p className="side-note">房间与道具在所有镜头共享。相机和演员姿势按镜头保存。</p></aside>
    <main className="workspace"><div className="workspace-toolbar"><span><i className="live-dot" />场景预览 <em>/</em> {shot.name}</span><div><button className={mode === 'translate' ? 'active' : ''} title="移动" onClick={() => setMode('translate')}><Move3D size={16} /></button><button className={mode === 'rotate' ? 'active' : ''} title="旋转" onClick={() => setMode('rotate')}><Rotate3D size={16} /></button><button onClick={() => viewport.current?.exportPng()}><Download size={16} />导出 PNG</button></div></div><div className="stage-area"><div className="aspect-frame" style={{ aspectRatio: String(aspect), width: aspect > 1.5 ? 'min(100%,1100px)' : aspect < 1 ? 'min(54%,610px)' : 'min(77%,850px)' }}><SceneViewport ref={viewport} project={project} shot={shot} selection={selection} mode={mode} poseEditBone={poseDragEnabled ? bone : null} onSelect={setSelection} onCameraChange={(position, target) => updateShot(value => ({ ...value, camera: { ...value.camera, position, target } }))} onTransformChange={(_, transform) => updateTransform(transform)} onPoseChange={updateBonePose} onModelError={setMessage} /></div></div><div className="bottom-strip"><span>场景 <b>{project.environment.width} × {project.environment.depth} × {project.environment.height} m</b></span><span>画幅 <b>{shot.aspect}</b></span><span>视角 <b>{shot.camera.fov}°</b></span><span className="message">{message}</span></div></main>
    <aside className="right-sidebar"><div className="tabs"><button className={panel === 'scene' ? 'active' : ''} onClick={() => setPanel('scene')}>场景</button><button className={panel === 'actor' ? 'active' : ''} onClick={() => setPanel('actor')}>角色</button></div><div className="inspector">
      {panel === 'scene' && <><section><h2><Camera size={16} />镜头设置</h2><label className="field-label">镜头名称<input value={shot.name} onChange={event => updateShot(value => ({ ...value, name: event.target.value }))} /></label><label className="field-label">画幅比例<select value={shot.aspect} onChange={event => updateShot(value => ({ ...value, aspect: event.target.value as Shot['aspect'] }))}>{(['16:9', '9:16', '1:1', '4:3', '2.39:1'] as const).map(item => <option key={item}>{item}</option>)}</select></label><label className="field-label">相机位置</label><VectorFields value={shot.camera.position} onChange={position => updateShot(value => ({ ...value, camera: { ...value.camera, position } }))} /><label className="field-label">注视目标</label><VectorFields value={shot.camera.target} onChange={target => updateShot(value => ({ ...value, camera: { ...value.camera, target } }))} /><label className="field-label">视角角度<input type="number" value={shot.camera.fov} onChange={event => updateShot(value => ({ ...value, camera: { ...value.camera, fov: Number(event.target.value) } }))} /></label></section><section><h2><Layers3 size={16} />房间环境</h2><label className="field-label">宽 / 高 / 深 · 米</label><VectorFields value={[project.environment.width, project.environment.height, project.environment.depth]} onChange={([width, height, depth]) => setProject(previous => ({ ...previous, environment: { ...previous.environment, width, height, depth } }))} /><div className="color-row"><label>地面<input type="color" value={project.environment.floorColor} onChange={event => setProject(previous => ({ ...previous, environment: { ...previous.environment, floorColor: event.target.value } }))} /></label><label>墙面<input type="color" value={project.environment.wallColor} onChange={event => setProject(previous => ({ ...previous, environment: { ...previous.environment, wallColor: event.target.value } }))} /></label></div></section>{prop && <section><h2><Box size={16} />道具位置</h2><label className="field-label">名称<input value={prop.name} onChange={event => updateProp(value => ({ ...value, name: event.target.value }))} /></label><TransformEditor value={prop.transform} onChange={value => updateProp(item => ({ ...item, transform: value }))} /><button className="danger" onClick={removeSelected}><Trash2 size={14} />移除道具</button></section>}</>}
      {panel === 'actor' && <><section><h2><UserRound size={16} />当前镜头的演员</h2><div className="actor-list">{shot.actors.map(item => <button key={item.id} className={selection?.id === item.id ? 'selected' : ''} onClick={() => setSelection({ kind: 'actor', id: item.id })}><UserRound size={15} />{item.name}</button>)}</div><button className="outline full" onClick={addActor}><Plus size={15} />添加演员到所有镜头</button></section>{actor ? <><section><h2><Move3D size={16} />位置与朝向</h2><label className="field-label">名称<input value={actor.name} onChange={event => updateActor(item => ({ ...item, name: event.target.value }))} /></label><TransformEditor value={actor.transform} onChange={value => updateActor(item => ({ ...item, transform: value }))} /><button className="danger" onClick={removeSelected}><Trash2 size={14} />移除演员</button></section><section><h2><UserRound size={16} />角色造型</h2><label className="field-label">模型<select aria-label="角色模型" value={actor.modelId || 'realistic'} onChange={event => setCharacterModel(event.target.value as CharacterModelId)}>{characterModels.map(model => <option key={model.id} value={model.id}>{model.name}</option>)}</select></label><div className="color-row character-colors"><label>整体染色<input aria-label="角色整体染色" type="color" value={actor.outfitColor || '#ffffff'} onChange={event => updateActor(item => ({ ...item, outfitColor: event.target.value }))} /></label></div><label className="field-label">头顶标记<input aria-label="头顶标记" value={actor.markerLabel ?? actor.name} placeholder="留空隐藏标记" onChange={event => updateActor(item => ({ ...item, markerLabel: event.target.value }))} /></label><div className="color-row"><label>标记颜色<input aria-label="标记颜色" type="color" value={actor.markerColor || '#c39760'} onChange={event => updateActor(item => ({ ...item, markerColor: event.target.value }))} /></label></div></section><section><h2><UserRound size={16} />姿势预设</h2><div className="preset-grid">{poseNames.map(name => <button key={name} onClick={() => applyPreset(name)}>{name}</button>)}</div><p className="hint">仅修改当前镜头的姿势。</p></section><section><h2><Rotate3D size={16} />骨骼微调</h2><label className="field-label">骨骼<select value={bone} onChange={event => setBone(event.target.value)}>{editableBones.map(([name, key]) => <option key={key} value={key}>{name} · {key}</option>)}</select></label><button className={`outline full pose-drag-toggle ${poseDragEnabled ? 'active' : ''}`} onClick={() => setPoseDragEnabled(value => !value)}><Move3D size={15} />{poseDragEnabled ? '退出视口拖动' : '在视口拖动此骨骼'}</button><p className="hint">{poseDragEnabled ? '拖动骨骼上的彩色圆环调整姿势，松开后保存到当前镜头。' : '选择骨骼后启用拖动；也可用下方滑块微调。'}</p>{([['X', '前后'], ['Y', '扭转'], ['Z', '开合']] as const).map(([axis, label], index) => <div className="bone-slider" key={axis}><span title={`${axis} 轴 · ${label}`}>{label}</span><input type="range" min="-180" max="180" aria-label={`骨骼 ${label}（${axis} 轴）角度`} aria-valuetext={`${actor.pose[bone]?.[index] || 0} 度`} value={actor.pose[bone]?.[index] || 0} onChange={event => updateActor(item => ({ ...item, poseSpace: 'character', pose: { ...item.pose, [bone]: (item.pose[bone] || [0, 0, 0]).map((value, at) => at === index ? Number(event.target.value) : value) as Vec3 } }))} /><output>{actor.pose[bone]?.[index] || 0}°</output></div>)}</section></> : <p className="empty">选择一位演员以编辑姿势。</p>}</>}
    </div></aside>
    <dialog className="service-dialog" ref={stopDialog} aria-labelledby="service-dialog-title">
      <form method="dialog">
        <h2 id="service-dialog-title">退出服务</h2>
        <p>退出前请先保存当前项目。</p>
        <footer><button type="submit">取消</button><button className="primary" type="submit" onClick={() => void stopService()}>确认退出</button></footer>
      </form>
    </dialog>
  </div>
}

export default App
