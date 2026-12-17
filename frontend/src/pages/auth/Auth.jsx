import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { Brand } from '../../layouts/Public'
import { Art } from '../../components/home/Hero'
import { http, store, warn } from '../../api'
const text = z.string().trim().min(1, 'Required'),
  email = z.email('Enter a valid email address'),
  password = z.string().min(8, 'Use at least 8 characters').max(72)
const confirm = (s) =>
  z
    .object(s)
    .refine((d) => d.confirmPassword === d.password, {
      message: 'Passwords must match',
      path: ['confirmPassword'],
    })
const schema = {
  register: confirm({
    fullName: text.min(2),
    email,
    mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
    rollNumber: text.regex(/^[\w/-]{1,40}$/, 'Invalid roll number'),
    batch: text,
    course: text,
    password,
    confirmPassword: password,
    terms: z.literal(true, { error: 'Accept the terms to continue' }),
  }),
  'forgot-password': z.object({ email }),
  'reset-password': confirm({ password, confirmPassword: password }),
  login: z.object({ identifier: text, password: text, remember: z.boolean() }),
}
export default function Auth() {
  const loc = useLocation(),
    path = loc.pathname.split('/').pop(),
    admin = loc.pathname.startsWith('/admin')
  const signup = path === 'register',
    login = path === 'login',
    forgot = path === 'forgot-password'
  const { site, setUser } = store(),
    go = useNavigate(),
    [visible, toggle] = useState({}),
    [sent, mark] = useState(false)
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema[path]) })
  const pw = watch('password') || ''
  const strength = [
    pw.length >= 8,
    /[A-Z]/.test(pw) && /[a-z]/.test(pw),
    /\d/.test(pw),
    /[^\w]/.test(pw),
  ].filter(Boolean).length
  async function submit(data) {
    try {
      const result = await http.post(admin ? '/admin/login' : '/auth/' + path, {
        ...data,
        ...(path === 'reset-password' && { token: loc.hash.slice(1) }),
      })
      if (forgot) {
        mark(true)
        return
      }
      if (!login && !signup) {
        toast.success('Password updated')
        go('/login')
        return
      }
      setUser(result)
      toast.success(signup ? 'Account created' : 'Signed in')
      go(
        admin
          ? '/admin/dashboard'
          : signup || !(await http.get('/enrollments/current'))
            ? '/choose-competition'
            : '/dashboard',
        { replace: true },
      )
    } catch (e) {
      warn(e)
    }
  }
  const input = (name, label, type = 'text', options) => (
    <label key={name}>
      {label}
      <div className="inputwrap">
        {options ? (
          <select {...register(name)}>
            <option value="">Select {label.toLowerCase()}</option>
            {options.map((x) => (
              <option key={x._id}>{x.name}</option>
            ))}
          </select>
        ) : (
          <input
            {...register(name)}
            autoComplete={
              type === 'password'
                ? login
                  ? 'current-password'
                  : 'new-password'
                : name === 'identifier'
                  ? 'username'
                  : name
            }
            type={visible[name] ? 'text' : type}
          />
        )}
        {type === 'password' && (
          <button
            type="button"
            className="peek"
            aria-label={'Toggle ' + label}
            onClick={() => toggle({ ...visible, [name]: !visible[name] })}
          >
            {visible[name] ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {name === 'password' && !login && (
        <>
          <progress max="4" value={strength} />
          <small>
            {pw ? ['Weak', 'Weak', 'Fair', 'Good', 'Strong'][strength] : 'At least 8 characters'}
          </small>
        </>
      )}
      {errors[name] && <small className="error">{errors[name].message}</small>}
    </label>
  )
  const title = admin
    ? 'Admin sign in'
    : signup
      ? 'Create your account'
      : login
        ? 'Student login'
        : forgot
          ? 'Forgot password?'
          : 'Reset password'
  return (
    <div className="authPage">
      <aside>
        <Brand />
        <div>
          <Art />
          <h2>Learn. Play. Compete. Conquer.</h2>
          <p>Prakshal IT Academy • Gandhinagar</p>
        </div>
      </aside>
      <div className="formSide">
        <div className="mobile">
          <Brand />
        </div>
        <form onSubmit={handleSubmit(submit)} noValidate className="stack">
          <div>
            <div className="eyebrow mb-2">Tech Battle {site.event.year}</div>
            <h1>{title}</h1>
          </div>
          {sent ? (
            <p>If the account exists, a reset link will arrive by email.</p>
          ) : signup && !site.event.registration ? (
            <p>Registration is closed for this event.</p>
          ) : (
            <>
              {signup && (
                <div className="formgrid">
                  {input('fullName', 'Full name')}
                  {input('email', 'Email address', 'email')}
                  {input('mobile', 'Mobile number', 'tel')}
                  {input('rollNumber', 'Roll number')}
                  {input('course', 'Course', 'text', site.courses)}
                  {input('batch', 'Batch', 'text', site.batches)}
                </div>
              )}
              {login && input('identifier', 'Email or roll number')}
              {forgot ? (
                input('email', 'Email address', 'email')
              ) : (
                <div className={login ? '' : 'formgrid'}>
                  {input('password', 'Password', 'password')}
                  {!login && input('confirmPassword', 'Confirm password', 'password')}
                </div>
              )}
              {signup && (
                <>
                  <label className="row">
                    <input type="checkbox" {...register('terms')} />I accept the{' '}
                    <Link className="link" target="_blank" to="/terms">
                      terms and conditions
                    </Link>
                  </label>
                  {errors.terms && <small className="error">{errors.terms.message}</small>}
                </>
              )}
              {login && (
                <div className="row spread">
                  <label className="row">
                    <input type="checkbox" {...register('remember')} />
                    Remember me
                  </label>
                  {!admin && (
                    <Link className="link" to="/forgot-password">
                      Forgot password?
                    </Link>
                  )}
                </div>
              )}
              <button className="btn" disabled={isSubmitting}>
                {isSubmitting ? (
                  <LoaderCircle className="animate-spin" />
                ) : signup ? (
                  'Register & Play'
                ) : login ? (
                  'Login'
                ) : forgot ? (
                  'Send reset link'
                ) : (
                  'Change password'
                )}
                <ArrowRight size={18} />
              </button>
            </>
          )}
          <p>
            {login && !admin ? 'New to Tech Battle? ' : 'Already registered? '}
            <Link className="link" to={login && !admin ? '/register' : '/login'}>
              {login && !admin ? 'Create account' : 'Student login'}
            </Link>
          </p>
          {!admin && login && (
            <Link className="link" to="/admin/login">
              Administrator sign in
            </Link>
          )}
        </form>
      </div>
    </div>
  )
}
