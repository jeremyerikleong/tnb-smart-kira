export default function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 border-t border-slate-800 text-center text-xs text-slate-500">
            <p>©{currentYear} TNB Smart Kira</p>
        </footer>
    )
}