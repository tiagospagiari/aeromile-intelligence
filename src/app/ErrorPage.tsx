import { Link, useRouteError } from 'react-router-dom'

export function ErrorPage({ notFound }: { notFound?: boolean }) {
  const err = useRouteError() as { message?: string } | undefined
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h1 className="text-lg font-semibold">{notFound ? 'Página não encontrada' : 'Algo deu errado'}</h1>
      <p className="mt-2 text-sm text-muted">{notFound ? 'O endereço não existe.' : err?.message ?? 'Erro inesperado. Seus dados continuam salvos.'}</p>
      <Link to="/" className="mt-4 inline-block text-sm font-medium text-info underline">
        Voltar para a Visão Geral
      </Link>
    </div>
  )
}
