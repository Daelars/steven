"use client";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white text-black p-4">
      {/* First main title line - Centered */}
      <h1 className="font-extrabold text-5xl md:text-7xl lg:text-8xl mb-2 leading-none text-center">
        WAIT... IS THAT
      </h1>

      {/* Second main title line - Centered, a bit closer to the first */}
      <h1 className="font-extrabold text-5xl md:text-7xl lg:text-8xl mb-12 leading-none text-center">
        STEVEN?!
      </h1>

      {/* Content block for the "Yup! It's your favorite legend..." and the long description */}
      {/* This block is centered, and its text will naturally wrap within its max-width */}
      <div className="max-w-2xl md:max-w-3xl lg:max-w-4xl text-center mb-12">
        <h2 className="font-bold text-3xl md:text-5xl lg:text-6xl mb-6 leading-tight">
          Yup! It's your favorite legend, Steven, live and direct!
        </h2>
        <p className="font-semibold text-xl md:text-3xl lg:text-4xl leading-relaxed">
          You know Steven, the icon from Norwich, right?
        </p>
      </div>

      {/* Button - Centered */}
      <button
        type="button"
        onClick={() => router.push("/videos")}
        className="px-10 py-5 text-xl md:text-2xl font-extrabold bg-black text-white rounded-lg shadow-lg hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-600 focus:ring-opacity-50 transition duration-300 ease-in-out transform hover:scale-105"
      >
        CLICK HERE FOR YOUR DAILY DOSE OF STEVEN!
      </button>
    </div>
  );
}
