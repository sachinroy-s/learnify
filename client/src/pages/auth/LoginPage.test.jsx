import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { LoginPage, RoleSelector } from './LoginPage.jsx';

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({ setUser: vi.fn() }),
}));

describe('LoginPage role selector', () => {
  it('renders Sign in as with Student selected by default and no Dev Quick Fill or demo names', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(html).toContain('Sign in as');
    expect(html).toContain('Sign in as Student');
    expect(html).toContain('aria-pressed="true"');
    expect(html).not.toContain('Dev Quick Fill');
    expect(html).not.toContain('Aarav Sharma');
    expect(html).not.toContain('Priya Nair');
  });

  it('calls onChange when another role is clicked and updates selected state', () => {
    const onChange = vi.fn();
    const element = RoleSelector({ value: 'student', onChange });
    const group = element.props.children[1];
    const buttons = group.props.children;

    expect(buttons[0].props['aria-pressed']).toBe(true);
    expect(buttons[1].props['aria-pressed']).toBe(false);
    expect(buttons[2].props['aria-pressed']).toBe(false);

    buttons[1].props.onClick();
    expect(onChange).toHaveBeenCalledWith('teacher');

    buttons[2].props.onClick();
    expect(onChange).toHaveBeenCalledWith('admin');

    const teacherHtml = renderToStaticMarkup(
      <RoleSelector value="teacher" onChange={onChange} />
    );
    expect(teacherHtml).toContain('aria-pressed="true"');
  });
});
