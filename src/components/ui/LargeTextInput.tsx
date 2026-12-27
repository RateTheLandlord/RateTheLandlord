interface IProps {
	title: string
	id: string
	value?: string
	setValue: (str: string) => void
	rows?: number
	maxLength?: number
	placeHolder?: string
	testid?: string
	length?: number
	limitText?: string
	backgroundColor?: string
}

const LargeTextInput = ({
	title,
	id,
	value,
	setValue,
	rows = 4,
	maxLength,
	placeHolder,
	testid = '',
	length,
	limitText,
	backgroundColor,
}: IProps) => {
	return (
		<div className='w-full'>
			<label htmlFor={id} className='text-primary-700 mt-2 block text-sm'>
				{title}
			</label>
			<div className='mt-1'>
				<textarea
					rows={rows}
					value={value ?? ''}
					maxLength={maxLength}
					name={id}
					id={id}
					onChange={(e) => setValue(e.target.value)}
					className='block w-full rounded-md border-gray-300 p-2 shadow-sm placeholder:text-gray-400 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm'
					placeholder={placeHolder}
					data-testid={testid}
					style={{ backgroundColor: backgroundColor || 'inherit' }}
				/>
				{limitText && value && length && (
					<div className='flex w-full justify-end'>
						<p
							data-testid='error-text'
							className={`text-xs ${
								value.length > length ? 'text-red-400' : 'text-black'
							}`}
						>
							{limitText}
						</p>
					</div>
				)}
			</div>
		</div>
	)
}

export default LargeTextInput
