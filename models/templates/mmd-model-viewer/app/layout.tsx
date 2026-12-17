import '../src/styles/tokens.css';
import '../src/styles/layout.css';
import '../src/styles/components.css';
import './studio.css';
import './timeline.css';
import './production.css';
import './characters.css';

export const metadata = { title: '模型预览 · 3D 角色展厅', icons: { icon: 'data:,' } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" data-theme="dark">
      <body>{children}</body>
    </html>
  );
}
