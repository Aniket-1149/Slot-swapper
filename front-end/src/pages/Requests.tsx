import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import type { SwapRequest, Event } from '../types';
import { format } from 'date-fns';

const Requests: React.FC = () => {
  const navigate = useNavigate();
  const [incoming, setIncoming] = useState<SwapRequest[]>([]);
  const [outgoing, setOutgoing] = useState<SwapRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondingToId, setRespondingToId] = useState<string | null>(null);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const data = await api.getSwapRequests();
      setIncoming(data.incoming);
      setOutgoing(data.outgoing);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = async (requestId: string, accept: boolean) => {
    if (respondingToId) return; // Prevent multiple responses at once
    
    setRespondingToId(requestId);
    try {
      await api.respondToSwapRequest(requestId, accept);
      alert(accept ? 'Swap accepted! Your calendars have been updated.' : 'Swap rejected.');
      await fetchRequests();
      // Optionally, notify the user to refresh their calendar
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to respond to request');
    } finally {
      setRespondingToId(null);
    }
  };

  const renderSlotInfo = (slot: Event) => (
    <div>
      <strong className="text-gray-800">{slot.title}</strong>
      <div className="text-sm text-gray-600 mt-1">
        {format(new Date(slot.startTime), 'PPP p')} - {format(new Date(slot.endTime), 'p')}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Swap Requests</h1>
          <button 
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
          >
            Back to Dashboard
          </button>
        </div>

        {loading ? (
          <p className="text-center text-gray-500 mt-12">Loading...</p>
        ) : (
          <div className="space-y-8">
            {/* Incoming Requests */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-2">Incoming Requests</h2>
              <p className="text-gray-600 mb-6 text-sm">
                Other users want to swap slots with you
              </p>
              {incoming.length === 0 ? (
                <p className="text-center text-gray-500 py-10">No incoming requests</p>
              ) : (
                <div className="space-y-4">
                  {incoming.map((request) => (
                    <div key={request._id} className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                      <div className="mb-4 text-gray-700">
                        <strong className="text-gray-800">{request.requesterId.name}</strong> wants to swap:
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center mb-5">
                        <div className="bg-white p-4 rounded-lg border border-gray-200">
                          <div className="text-xs uppercase font-semibold text-gray-500 mb-2">They offer:</div>
                          {renderSlotInfo(request.requesterSlotId)}
                        </div>
                        <div className="text-2xl text-blue-600 text-center hidden md:block">⇄</div>
                        <div className="md:hidden text-center text-gray-400">↓</div>
                        <div className="bg-white p-4 rounded-lg border border-gray-200">
                          <div className="text-xs uppercase font-semibold text-gray-500 mb-2">For your:</div>
                          {renderSlotInfo(request.targetSlotId)}
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleRespond(request._id, true)}
                          disabled={respondingToId === request._id}
                          className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors"
                        >
                          {respondingToId === request._id ? 'Accepting...' : 'Accept'}
                        </button>
                        <button
                          onClick={() => handleRespond(request._id, false)}
                          disabled={respondingToId === request._id}
                          className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors"
                        >
                          {respondingToId === request._id ? 'Rejecting...' : 'Reject'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Outgoing Requests */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-2">Outgoing Requests</h2>
              <p className="text-gray-600 mb-6 text-sm">
                Swap requests you've sent (waiting for response)
              </p>
              {outgoing.length === 0 ? (
                <p className="text-center text-gray-500 py-10">No outgoing requests</p>
              ) : (
                <div className="space-y-4">
                  {outgoing.map((request) => (
                    <div key={request._id} className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                      <div className="mb-4 text-gray-700">
                        Waiting for <strong className="text-gray-800">{request.targetUserId.name}</strong> to respond
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center mb-5">
                        <div className="bg-white p-4 rounded-lg border border-gray-200">
                          <div className="text-xs uppercase font-semibold text-gray-500 mb-2">You offered:</div>
                          {renderSlotInfo(request.requesterSlotId)}
                        </div>
                        <div className="text-2xl text-blue-600 text-center hidden md:block">⇄</div>
                        <div className="md:hidden text-center text-gray-400">↓</div>
                        <div className="bg-white p-4 rounded-lg border border-gray-200">
                          <div className="text-xs uppercase font-semibold text-gray-500 mb-2">For their:</div>
                          {renderSlotInfo(request.targetSlotId)}
                        </div>
                      </div>
                      <div className="inline-block px-4 py-2 bg-amber-100 text-amber-800 rounded-lg font-semibold text-sm">
                        Pending...
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Requests;
