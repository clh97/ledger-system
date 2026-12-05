import { Target } from 'lucide-react'

export default function Projects() {
    return (
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700 p-8">
            <div className="flex items-center gap-3 mb-4">
                <Target className="w-8 h-8 text-slate-900 dark:text-white" />
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Projects</h2>
            </div>
            <p className="text-slate-600 dark:text-slate-400">
                Project tracking and budgeting coming soon...
            </p>
        </div>
    )
}
