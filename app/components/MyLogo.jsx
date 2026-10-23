import { Cannabis } from "lucide-react";

export function MyLogo() {
    return (
        <div>
            <Cannabis className="w-8 h-8"></Cannabis>
        </div>
    );
}

export function MyWebLogo() {
    return (
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-black">
            <Cannabis className="w-5 h-5 text-white" strokeWidth={2} />
        </div>
    );
}
