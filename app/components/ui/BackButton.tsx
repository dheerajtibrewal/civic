import Link from 'next/link'

interface BackButtonProps {
  href?: string
  label?: string
}

export const BackButton: React.FC<BackButtonProps> = ({
  href = '/',
  label = 'Back to Dashboard',
}) => {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 text-primary hover:text-primary-dark transition-colors mb-8"
    >
      <span className="material-symbols-outlined text-xl">arrow_back</span>
      <span className="text-body-md font-semibold">{label}</span>
    </Link>
  )
}
