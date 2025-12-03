'use client';

import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    ColumnDef,
} from '@tanstack/react-table';
import { LeaderboardEntry } from '@/lib/features/game/gameSlice';

interface LeaderboardTableProps {
    data: LeaderboardEntry[];
    isLoading?: boolean;
}

// Column definitions
const columns: ColumnDef<LeaderboardEntry>[] = [
    {
        accessorKey: 'rank',
        header: 'Rank',
        cell: ({ row }) => {
            const index = row.index + 1;
            return (
                <div className="flex items-center gap-2">
                    <span className="text-gray-900 font-bold text-base lg:text-lg">{index}</span>
                </div>
            );
        },
    },
    {
        accessorKey: 'schoolName',
        header: 'School Name',
        cell: ({ getValue }) => (
            <div className="text-gray-900 font-semibold text-sm lg:text-base xl:text-lg truncate">{getValue() as string}</div>
        ),
    },
    {
        accessorKey: 'teamName',
        header: 'Team Name',
        cell: ({ getValue }) => (
            <div className="text-gray-900 font-semibold text-sm lg:text-base xl:text-lg truncate">{getValue() as string}</div>
        ),
    },
    {
        accessorKey: 'totalScore',
        header: () => <div className="text-right">Score</div>,
        cell: ({ getValue }) => (
            <div className="text-gray-900 font-bold text-base lg:text-lg xl:text-xl text-right">
                {getValue() as number}
            </div>
        ),
    },
];

export default function LeaderboardTable({ data, isLoading }: LeaderboardTableProps) {
    const table = useReactTable({
        data: data || [],
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    if (isLoading) {
        return (
            <div className="w-full h-full flex items-center justify-center">
                <p className="text-gray-500 font-sf-pro text-lg">Loading leaderboard...</p>
            </div>
        );
    }

    return (
        <div className="w-full h-full flex flex-col space-y-2">
            <div className="bg-white rounded-lg overflow-hidden shadow-md border border-gray-200 flex-1 min-h-0 flex flex-col">
                <table className="w-full table-fixed">
                    <thead className="bg-edat-primary">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <tr key={headerGroup.id}>
                                {headerGroup.headers.map((header) => (
                                    <th
                                        key={header.id}
                                        className="px-4 lg:px-6 py-2 lg:py-3 text-left text-white font-bold text-base lg:text-lg xl:text-xl"
                                    >
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(
                                                header.column.columnDef.header,
                                                header.getContext()
                                            )}
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>
                    <tbody className="bg-white">
                        {table.getRowModel().rows.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-4 lg:px-6 py-8 text-center text-gray-500">
                                    No leaderboard data available
                                </td>
                            </tr>
                        ) : (
                            table.getRowModel().rows.map((row, index) => (
                                <tr
                                    key={row.id}
                                    className={`
                    border-b border-gray-100 last:border-b-0
                    ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                  `}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <td key={cell.id} className="px-4 lg:px-6 py-2 lg:py-3">
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="bg-edat-primary rounded-lg px-4 lg:px-6 py-2 lg:py-3 shadow-md flex-shrink-0">
                <p className="font-sf-pro text-sm lg:text-base xl:text-lg font-bold text-white">
                    Machine&apos;s Rationale for Question 7: &quot;Advance Solid State Batteries&quot; - Failed To apply simple Logic
                </p>
            </div>
        </div>
    );
}
