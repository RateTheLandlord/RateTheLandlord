interface IProps {
	title: string
	value: string | number | undefined | null
	setValue: (str: string) => void
	placeHolder?: string
	id: string
	error?: boolean
	errorText?: string
	testid?: string
	inputTestId?: string
	required?: boolean
	min?: number
	maxLength?: number
	type?: string
	width?: string
	backgroundColor?: string
}

const TextInput = ({
	title,
	value,
	setValue,
	placeHolder,
	id,
	error = false,
	errorText,
	testid,
	inputTestId,
	required,
	min,
	maxLength,
	type = 'text',
	width,
	backgroundColor,
}: IProps) => {
	return (
		<div
			data-testid={testid || ''}
			className='mx-0.5 mb-0.5 w-full pr-1 sm:col-span-1'
		>
			<label htmlFor={id} className='block text-sm text-gray-700 sm:mt-px'>
				{title}
			</label>
			<div className='pt-0.5'>
				<div className='sm:col-span-2 sm:mt-0'>
					<input
						required={required}
						min={min}
						maxLength={maxLength}
						onChange={(e) => setValue(e.target.value)}
						type={type}
						name={id}
						id={id}
						value={value ?? ''}
						placeholder={placeHolder}
						data-testid={inputTestId ?? (testid ? `${testid}input` : undefined)}
						style={{
							...(width ? { width } : {}),
							...(backgroundColor ? { backgroundColor } : {}),
						}}
						className={`block w-full rounded-md border-gray-300 p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm ${
							error ? 'border-red-400' : ''
						}`}
					/>
				</div>
				{error && <p className='text-xs text-red-400'>{errorText}</p>}
			</div>
		</div>
	)
}

export default TextInput
