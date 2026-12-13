import { ProgressiveBlur } from '@/components/core/progressive-blur';

export function ProgressiveBlurBasic({image,record}) {
  return (
    <div className='relative my-4 aspect-square w-[300px] overflow-hidden rounded-[4px]'>
      <img
        src={image}
        alt='Dream map'
        className='absolute inset-0'
      />
      <ProgressiveBlur
        className='pointer-events-none absolute bottom-0 left-0 h-[50%] w-full'
        blurIntensity={6}
      />
      <div className='absolute bottom-0 left-0'>
        <div className='flex flex-col items-start gap-0 px-5 py-4'>
          <p className='text-base font-medium text-white'>{record.title}</p>
          <span className='mb-2 text-base text-zinc-300'>{record.date}</span>
          <p className='text-base text-white'>{record.themes}</p>
        </div>
      </div>
    </div>
  );
}
