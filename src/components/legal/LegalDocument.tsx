import type { LegalDocumentContent } from '@/lib/legal/documents'

export default function LegalDocument({
	content,
}: {
	content: LegalDocumentContent
}) {
	return (
		<article className='mx-auto w-full max-w-7xl space-y-4 bg-white px-6 text-lg lg:px-8'>
			<h1 className='mt-2 text-center text-3xl leading-8 text-gray-900 sm:text-4xl'>
				{content.title}
			</h1>
			<p>{content.introduction}</p>
			{Object.entries(content.sections).map(([id, section]) => (
				<section key={id} className='space-y-2'>
					<h2 className='font-semibold'>{section.heading}</h2>
					{section.subheading && (
						<h3 className='underline'>{section.subheading}</h3>
					)}
					{section.paragraphs.map((paragraph) => (
						<p key={paragraph}>{paragraph}</p>
					))}
				</section>
			))}
		</article>
	)
}
