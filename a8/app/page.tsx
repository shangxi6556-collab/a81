'use client';

import { useState, useEffect } from 'react';
import { formatEther, parseEther } from 'viem';
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useBalance,
} from 'wagmi';
import { base } from 'wagmi/chains';

// ==================== 合约地址 & ABI ====================
const LOTTERY_ADDRESS = '0x你的A8Lottery合约地址部署后填这里';
const MEME_ADDRESS = '0x4d91e6f6b8e1d4a24f9a4db2e4a9f4c4d4e4f4a4b';

const LOTTERY_ABI = [/* 把上面整个合约的 ABI 完整粘贴在这里（Remix 或 hardhat 编译后复制） */] as const;

const MEME_ABI = [
  { inputs: [{ internalType: "address", name: "spender", type: "address" }, { internalType: "uint256", name: "amount", type: "uint256" }], name: "approve", outputs: [{ internalType: "bool", name: "", type: "bool" }], stateMutability: "nonpayable", type: "function" },
  { inputs: [], name: "symbol", outputs: [{ internalType: "string", name: "", type: "string" }], stateMutability: "view", type: "function" },
] as const;

// =======================================================
export default function A8LotteryDapp() {
  const { address, isConnected } = useAccount();
  const [tickets, setTickets] = useState('1');

  // 读取合约数据
  const { data: roundInfo } = useReadContract({
    address: LOTTERY_ADDRESS,
    abi: LOTTERY_ABI,
    functionName: 'getCurrentRound',
    chainId: base.id,
  });

  const { data: prizePool } = useReadContract({
    address: LOTTERY_ADDRESS,
    abi: LOTTERY_ABI,
    functionName: 'getCurrentPrizePool',
    chainId: base.id,
  });

  const { data: memeBalance } = useBalance({
    address,
    token: MEME_ADDRESS,
    chainId: base.id,
  });

  // 交易
  const { writeContract: approve, data: approveHash } = useWriteContract();
  const { writeContract: buy, data: buyHash } = useWriteContract();

  const { isLoading: approving } = useWaitForTransactionReceipt({ hash: approveHash });
  const { isLoading: buying } = useWaitForTransactionReceipt({ hash: buyHash });

  const cost = Number(tickets) * 1000;

  return (
    <div className="min-h-screen bg-gradient-to-b from-black to-purple-900 text-white">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-6xl font-bold text-center mb-4 bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-blue-500">
          A8 四叶草彩票
        </h1>
        <p className="text-center text-xl mb-12">每 6 小时一期 • 1000 4.MEME = 1 张彩票</p>

        {!isConnected ? (
          <div className="text-center">
            <w3m-button size="lg" />
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              <div className="bg-white/10 backdrop-blur rounded-2xl p-8">
                <p className="text-gray-300">当前期数</p>
                <p className="text-5xl font-bold">#{roundInfo ? Number(roundInfo[0]) : '-'}</p>
              </div>
              <div className="bg-white/10 backdrop-blur rounded-2xl p-8">
                <p className="text-gray-300">当前奖池</p>
                <p className="text-5xl font-bold text-green-400">
                  {(prizePool ? Number(formatEther(prizePool)) : 0).toFixed(2)} 4.MEME
                </p>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur rounded-2xl p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p>你的 4.MEME 余额</p>
                  <p className="text-2xl font-bold">{memeBalance ? Number(formatEther(memeBalance.value)).toFixed(2) : '0'} 4.MEME</p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block mb-2 text-lg">购买张数（1 张 = 1000 4.MEME）</label>
                  <input
                    type="number"
                    min="1"
                    value={tickets}
                    onChange={(e) => setTickets(e.target.value)}
                    className="w-full p-4 rounded-xl bg-white/20 text-white text-2xl"
                  />
                  <p className="mt-2 text-gray-300">总计花费：{cost.toLocaleString()} 4.MEME</p>
                </div>

                <div className="flex gap-4">
                  <button
                    disabled={approving || Number(tickets) <= 0}
                    onClick={() =>
                      approve({
                        address: MEME_ADDRESS,
                        abi: MEME_ABI,
                        functionName: 'approve',
                        args: [LOTTERY_ADDRESS, parseEther(cost.toString())],
                        chainId: base.id,
                      })
                    }
                    className="flex-1 py-4 px-8 bg-yellow-500 hover:bg-yellow-400 rounded-xl font-bold text-black disabled:opacity-50"
                  >
                    {approving ? 'Approving...' : '1. Approve 4.MEME'}
                  </button>

                  <button
                    disabled={buying || Number(tickets) <= 0}
                    onClick={() =>
                      buy({
                        address: LOTTERY_ADDRESS,
                        abi: LOTTERY_ABI,
                        functionName: 'buyTickets',
                        args: [BigInt(tickets)],
                        chainId: base.id,
                      })
                    }
                    className="flex-1 py-4 px-8 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 rounded-xl font-bold disabled:opacity-50"
                  >
                    {buying ? '购买中...' : '2. 立即购买彩票'}
                  </button>
                </div>
              </div>
            </div>

            <p className="text-center mt-12 text-gray-400">
              50% 奖池归中奖者 • 45% 滚入下一期 • 5% 社区金库
            </p>
          </>
        )}
      </div>
    </div>
  );
}