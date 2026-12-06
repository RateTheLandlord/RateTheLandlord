const LandlordBanner = ({ message }: { message: string }) => {
	return (
		<div className='rounded-xl bg-red-200 p-1'>
			<div className='text-center sm:py-1'>
				<p>{message}</p>
			</div>
		</div>
	)
}

export default LandlordBanner
