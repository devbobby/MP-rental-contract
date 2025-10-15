import React from 'react';
import { Link } from 'react-router-dom';

const MachineCard = ({ machine }) => {
  return (
    <div className="machine-card">
      <img src={machine.image} alt={machine.name} />
      <div className="card-content">
        <h3>{machine.name}</h3>
        <p className="price">${machine.rentPrice}/day</p>
        <p className="location">{machine.location}</p>
        <p className="description">{machine.description.substring(0, 100)}...</p>
        <Link to={`/machine/${machine._id}`} className="btn btn-primary">
          View Details
        </Link>
      </div>
    </div>
  );
};

export default MachineCard;