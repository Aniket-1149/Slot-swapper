import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import type { Event } from '../types';
import { EventStatus } from '../types';
import { format } from 'date-fns';

const Marketplace: React.FC = () => {
  const navigate = useNavigate();
  const [swappableSlots, setSwappableSlots] = useState<Event[]>([]);
  const [mySwappableSlots, setMySwappableSlots] = useState<Event[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCreatingSwap, setIsCreatingSwap] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [slots, myEvents] = await Promise.all([
        api.getSwappableSlots(),
        api.getEvents()
      ]);
      setSwappableSlots(slots);
      setMySwappableSlots(myEvents.filter((e: Event) => e.status === EventStatus.SWAPPABLE));
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestSwap = async (mySlotId: string, theirSlotId: string) => {
    if (isCreatingSwap) return; // Prevent double submission
    
    setIsCreatingSwap(true);
    try {
      await api.createSwapRequest(mySlotId, theirSlotId);
      alert('Swap request sent successfully!');
      setSelectedSlot(null);
      await fetchData();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to send swap request');
    } finally {
      setIsCreatingSwap(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Marketplace</h1>
          <button 
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
          >
            Back to Dashboard
          </button>
        </div>

        <p className="text-gray-600 mb-6 text-sm md:text-base">
          Browse available swappable slots from other users. Click "Request Swap" to offer one of your
          swappable slots in exchange.
        </p>

        {loading ? (
          <p className="text-center text-gray-500 mt-12">Loading...</p>
        ) : swappableSlots.length === 0 ? (
          <p className="text-center text-gray-500 text-lg mt-12">No swappable slots available at the moment.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {swappableSlots.map((slot) => {
              const owner = typeof slot.userId === 'object' ? slot.userId : null;
              return (
                <div key={slot._id} className="bg-white rounded-lg shadow-md p-5 hover:shadow-lg transition-shadow">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">{slot.title}</h3>
                  <p className="text-sm text-gray-600 mb-1">
                    Owner: {owner?.name || 'Unknown'}
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    {format(new Date(slot.startTime), 'PPP p')} -{' '}
                    {format(new Date(slot.endTime), 'p')}
                  </p>
                  <button
                    onClick={() => setSelectedSlot(slot)}
                    disabled={mySwappableSlots.length === 0}
                    className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-green-600"
                  >
                    Request Swap
                  </button>
                  {mySwappableSlots.length === 0 && (
                    <p className="text-amber-600 text-xs mt-2 text-center">
                      You need at least one swappable slot to request a swap
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Swap Request Modal */}
        {selectedSlot && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl font-bold mb-4 text-gray-800">Select Your Slot to Offer</h2>
              <div className="bg-blue-50 p-4 rounded-lg mb-6">
                <p className="text-gray-700 mb-1">You're requesting: <strong>{selectedSlot.title}</strong></p>
                <p className="text-gray-600 text-sm">{format(new Date(selectedSlot.startTime), 'PPP p')}</p>
              </div>

              <h3 className="text-lg font-semibold mb-3 text-gray-800">Your Swappable Slots:</h3>
              <div className="space-y-3 mb-6">
                {mySwappableSlots.map((slot) => (
                  <div
                    key={slot._id}
                    onClick={() => !isCreatingSwap && handleRequestSwap(slot._id, selectedSlot._id)}
                    className={`p-4 bg-blue-50 hover:bg-blue-100 rounded-lg border-2 border-transparent hover:border-blue-500 cursor-pointer transition-all ${
                      isCreatingSwap ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <h4 className="font-semibold text-gray-800">{slot.title}</h4>
                    <p className="text-sm text-gray-600">{format(new Date(slot.startTime), 'PPP p')}</p>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setSelectedSlot(null)}
                disabled={isCreatingSwap}
                className="w-full px-4 py-2 bg-gray-500 hover:bg-gray-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
              >
                {isCreatingSwap ? 'Sending Request...' : 'Cancel'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Marketplace;
